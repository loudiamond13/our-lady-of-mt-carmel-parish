// The clock, the waiting and the request are stand-ins. No host is contacted.
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { createServer } from 'node:net';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { AddressError, healthAddress, readAnswer, waitForDown, waitForHealth } from './wait-for-health.mjs';

const address = 'https://site.invalid';
const planted = 'planted-name.invalid';
const ok = { status: 200, body: '{"app":"ok","database":"ok"}' };
const noDatabase = { status: 503, body: '{"app":"ok","database":"unavailable"}' };
const offlinePage = { status: 503, body: '<!doctype html><title>Updating</title>' };

const failure = (code) => Object.assign(new Error(`could not reach https://${planted} (${code})`), { code });

// A clock that only moves when the waiting or a request takes time. `answer` gets the time of the
// ask and gives { answer } or { error }, and how long it takes. Without `takes` it takes 0.
function standIn(answer) {
  let time = 0;
  const asks = [];
  return {
    asks,
    time: () => time,
    now: () => time,
    sleep: async (ms) => {
      time += ms;
    },
    request: async (url, { timeout }) => {
      asks.push({ at: time, url: String(url), timeout });
      const step = answer(time, asks.length);
      const takes = step.hangs ? timeout : (step.takes ?? 0);
      time += takes;
      if (step.hangs) throw failure('ABORT_ERR');
      if (step.error) throw step.error;
      return step.answer;
    },
  };
}

test('a healthy answer ends the wait at the first ask of /health', async () => {
  const clock = standIn(() => ({ answer: ok }));
  assert.equal(await waitForHealth(address, clock), 'healthy');
  assert.deepEqual(clock.asks, [{ at: 0, url: 'https://site.invalid/health', timeout: 10_000 }]);
});

test('only status 200 with the exact answer is healthy', async () => {
  const others = [
    { status: 200, body: '<!doctype html><div id="root"></div>' },
    { status: 200, body: '{"app":"ok","database":"unavailable"}' },
    { status: 200, body: '{"database":"ok","app":"ok"}' },
    { status: 200, body: `${ok.body}\n` },
    { status: 201, body: ok.body },
    { status: 302, body: ok.body },
    { status: 503, body: ok.body },
  ];
  for (const other of others) {
    const clock = standIn(() => ({ answer: other }));
    assert.equal(await waitForHealth(address, clock), 'not healthy', JSON.stringify(other));
  }
});

test('it asks again every few seconds until 2 minutes are over', async () => {
  const clock = standIn(() => ({ answer: noDatabase }));
  assert.equal(await waitForHealth(address, clock), 'not healthy');
  const times = clock.asks.map((ask) => ask.at);
  assert.deepEqual(times.slice(0, 3), [0, 3_000, 6_000]);
  assert.equal(times.at(-1), 119_000);
  assert.equal(clock.time(), 120_000);
});

test('a healthy answer in the last second counts', async () => {
  const clock = standIn((at) => (at >= 119_000 ? { answer: ok, takes: 1_000 } : { answer: noDatabase }));
  assert.equal(await waitForHealth(address, clock), 'healthy');
  assert.equal(clock.time(), 120_000);
});

test('a healthy answer after the 2 minutes does not count', async () => {
  const clock = standIn((at) => (at >= 119_000 ? { answer: ok, takes: 1_001 } : { answer: noDatabase }));
  assert.equal(await waitForHealth(address, clock), 'not healthy');
});

test('one request that hangs is cut off after 10 seconds and the wait goes on', async () => {
  const clock = standIn((at, count) => (count === 1 ? { hangs: true } : { answer: ok }));
  assert.equal(await waitForHealth(address, clock), 'healthy');
  assert.deepEqual(
    clock.asks.map((ask) => [ask.at, ask.timeout]),
    [
      [0, 10_000],
      [13_000, 10_000],
    ],
  );
});

test('when every request hangs the word is no answer, after 2 minutes and no longer', async () => {
  const clock = standIn(() => ({ hangs: true }));
  assert.equal(await waitForHealth(address, clock), 'no answer');
  assert.equal(clock.time(), 120_000);
  assert.ok(clock.asks.every((ask) => ask.timeout > 0 && ask.at + ask.timeout <= 120_000));
});

test('a last request with less than its time does not replace what was answered before', async () => {
  const clock = standIn((at) => (at >= 119_000 ? { hangs: true } : { answer: noDatabase }));
  assert.equal(await waitForHealth(address, clock), 'not healthy');
});

test('a certificate that is not accepted is named as that', async () => {
  const codes = ['DEPTH_ZERO_SELF_SIGNED_CERT', 'CERT_HAS_EXPIRED', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'];
  for (const code of [...codes, 'ERR_TLS_CERT_ALTNAME_INVALID']) {
    const clock = standIn(() => ({ error: failure(code) }));
    assert.equal(await waitForHealth(address, clock), 'certificate not accepted', code);
  }
});

test('any other failed request is no answer, and the planted address is in no word', async () => {
  for (const code of ['ECONNREFUSED', 'ENOTFOUND', 'ECONNRESET', undefined]) {
    const clock = standIn(() => ({ error: failure(code) }));
    assert.equal(await waitForHealth(address, clock), 'no answer', String(code));
  }
});

test('the app is down when it answers 503 and it is not its own health answer', async () => {
  const clock = standIn((at, count) => ({ answer: count < 3 ? ok : offlinePage }));
  assert.equal(await waitForDown(address, clock), 'down');
  assert.equal(clock.asks.length, 3);
});

test('an app that only lost its database still runs, so it is not down', async () => {
  const clock = standIn(() => ({ answer: noDatabase }));
  assert.equal(await waitForDown(address, clock), 'not healthy');
});

test('the wait for down ends after 30 seconds, and says what was answered', async () => {
  const rows = [
    [{ answer: ok }, 'healthy'],
    [{ answer: { status: 404, body: '' } }, 'not healthy'],
    [{ error: failure('ECONNREFUSED') }, 'no answer'],
    [{ error: failure('CERT_HAS_EXPIRED') }, 'certificate not accepted'],
  ];
  for (const [step, word] of rows) {
    const clock = standIn(() => step);
    assert.equal(await waitForDown(address, clock), word);
    assert.equal(clock.time(), 30_000, word);
  }
});

test('a down answer after the 30 seconds does not count', async () => {
  const clock = standIn((at) => (at >= 29_000 ? { answer: offlinePage, takes: 1_001 } : { answer: ok }));
  assert.equal(await waitForDown(address, clock), 'healthy');
});

test('a stop ends the wait at once', async () => {
  const controller = new AbortController();
  const clock = standIn(() => {
    controller.abort();
    return { answer: noDatabase };
  });
  assert.equal(await waitForHealth(address, { ...clock, stop: controller.signal }), 'not healthy');
  assert.equal(clock.asks.length, 1);
});

test('an address that is not https is refused before any request, without naming it', async () => {
  const bad = [`http://${planted}`, planted, `ftp://${planted}`, '', undefined, `mailto:a.${planted}`];
  for (const value of bad) {
    const clock = standIn(() => ({ answer: ok }));
    for (const wait of [waitForHealth, waitForDown]) {
      await assert.rejects(wait(value, clock), (error) => {
        assert.ok(error instanceof AddressError);
        assert.equal(error.message, 'The address of the website must start with https.');
        assert.ok(!JSON.stringify({ ...error }).includes(planted));
        return true;
      });
    }
    assert.equal(clock.asks.length, 0, String(value));
  }
});

test('the health address is /health of the site', () => {
  assert.equal(healthAddress('https://site.invalid/').href, 'https://site.invalid/health');
  assert.equal(healthAddress('https://site.invalid/news').href, 'https://site.invalid/health');
});

// A stand-in for `https.get`, which never follows a redirect by itself.
function transport(status, body) {
  const calls = [];
  const get = (url, options, answered) => {
    calls.push({ url: String(url), options });
    const request = new EventEmitter();
    const response = new PassThrough();
    response.statusCode = status;
    response.headers = { location: `https://${planted}/elsewhere` };
    setImmediate(() => {
      answered(response);
      response.end(body);
    });
    return request;
  };
  return { calls, get };
}

test('a redirect is one request, and it is given back as it is', async () => {
  const { calls, get } = transport(302, '');
  const answer = await readAnswer(healthAddress(address), { timeout: 10_000, get });
  assert.deepEqual(answer, { status: 302, body: '' });
  assert.equal(calls.length, 1);
});

test('the certificate is always checked', async () => {
  const { calls, get } = transport(200, ok.body);
  assert.deepEqual(await readAnswer(healthAddress(address), { timeout: 10_000, get }), ok);
  assert.equal(calls[0].options.rejectUnauthorized, true);
  assert.ok(calls[0].options.signal instanceof AbortSignal);
});

test('a very long answer is cut, and it is not healthy', async () => {
  const { get } = transport(200, ok.body + 'x'.repeat(100_000));
  const answer = await readAnswer(healthAddress(address), { timeout: 10_000, get });
  assert.ok(answer.body.length < 10_000);
  assert.notEqual(answer.body, ok.body);
});

// Our own server on this machine, which takes the connection and says nothing.
test('a request that hangs is cut off by its time limit', async (t) => {
  const sockets = [];
  const server = createServer((socket) => sockets.push(socket));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    for (const socket of sockets) socket.destroy();
    server.close();
  });
  const url = new URL(`https://127.0.0.1:${server.address().port}/health`);
  await assert.rejects(readAnswer(url, { timeout: 200 }), (error) => error.name === 'AbortError');
});
