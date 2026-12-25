import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { run } from './with-app.mjs';

const module = new URL('./with-app.mjs', import.meta.url);
const scratch = mkdtempSync(join(tmpdir(), 'with-app-test-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

const page = { status: 200, body: '<title>Our Lady of Mt. Carmel Parish</title>' };
const usual = ['published', '--', 'scan', '--fast'];

// The app, the page, the command and the clock are stand-ins. No .NET and no port.
function fakes({ busy = false, reads = [page], code = 0, endsEarly = false } = {}) {
  const seen = { events: [], said: [], starts: [], commands: [] };
  let clock = 0;
  let finish;
  const done = new Promise((resolve) => (finish = resolve));
  if (endsEarly) finish({ code: 134 });
  const parts = {
    answers: async () => busy,
    certificate: (folder) => {
      seen.temporary = folder;
      return 'a certificate';
    },
    startApp: (args, env) => {
      seen.events.push('app starts');
      seen.starts.push({ args, env });
      return {
        done,
        kill: () => {
          seen.events.push('app is stopped');
          finish({ code: null });
        },
      };
    },
    readPage: async (ca) => {
      assert.equal(ca, 'a certificate');
      seen.events.push('page is read');
      const next = reads.length > 1 ? reads.shift() : reads[0];
      if (next instanceof Error) throw next;
      return next;
    },
    runCommand: async (command, out) => {
      seen.events.push('command runs');
      seen.commands.push({ command, out });
      return code;
    },
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    say: (line) => seen.said.push(line),
  };
  return { seen, parts };
}

const refused = () => Object.assign(new Error('not yet'), { code: 'ECONNREFUSED' });

async function refuses(args, options, why) {
  const { seen, parts } = fakes(options);
  assert.equal(await run(args, parts), 70);
  assert.deepEqual(seen.commands, [], 'the command must not run');
  assert.match(seen.said.join('\n'), why);
  return seen;
}

for (const [what, args] of [
  ['nothing', []],
  ['no folder', ['--', 'scan']],
  ['no command', ['published']],
  ['nothing after the two dashes', ['published', '--']],
  ['no two dashes', ['published', 'scan']],
  ['a log without a file', ['published', '--log', '--', 'scan']],
  ['an unknown option', ['published', '--quiet', '--', 'scan']],
]) {
  test(`a call with ${what} ends with 70 and starts nothing`, async () => {
    const seen = await refuses(args, {}, /use: node tools\/with-app\.mjs/);
    assert.deepEqual(seen.events, []);
  });
}

test('an address that already answers ends with 70, and the other program is left alone', async () => {
  const seen = await refuses(usual, { busy: true }, /already answers/);
  assert.deepEqual(seen.events, []);
});

test('no certificate ends with 70 and starts nothing', async () => {
  const { seen, parts } = fakes();
  parts.certificate = () => {
    throw new Error('no certificate');
  };
  assert.equal(await run(usual, parts), 70);
  assert.deepEqual([seen.commands, seen.events], [[], []]);
});

test('a log file that cannot be opened ends with 70 and starts nothing', async () => {
  const log = join(scratch, 'no-such-folder', 'run.log');
  const seen = await refuses(['published', '--log', log, '--', 'scan'], {}, /log/);
  assert.deepEqual(seen.events, []);
});

test('an app that ends early ends with 70', async () => {
  await refuses(usual, { endsEarly: true, reads: [refused()] }, /ended early/);
});

test('an app that ends right after its answer ends with 70', async () => {
  await refuses(usual, { endsEarly: true }, /ended early/);
});

test('no answer within 60 seconds ends with 70 and stops the app', async () => {
  const seen = await refuses(usual, { reads: [refused()] }, /60 seconds.*ECONNREFUSED/);
  assert.equal(seen.events.at(-1), 'app is stopped');
});

for (const [what, answer] of [
  ['an error status', { ...page, status: 500 }],
  ['a redirect', { ...page, status: 307 }],
  ['another page', { status: 200, body: '<title>Error</title>' }],
]) {
  test(`${what} ends with 70 and stops the app`, async () => {
    const seen = await refuses(usual, { reads: [answer] }, /not the page of the parish/);
    assert.equal(seen.events.at(-1), 'app is stopped');
  });
}

test('the command runs once while the app is up, and the app is stopped after it', async () => {
  const { seen, parts } = fakes({ reads: [refused(), refused(), page] });
  assert.equal(await run(usual, parts), 0);
  assert.deepEqual(seen.events, [
    'app starts',
    'page is read',
    'page is read',
    'page is read',
    'command runs',
    'app is stopped',
  ]);
  assert.deepEqual(seen.commands, [{ command: ['scan', '--fast'], out: undefined }]);
});

test('the script ends with the code of a command that failed, and still stops the app', async () => {
  const { seen, parts } = fakes({ code: 3 });
  assert.equal(await run(usual, parts), 3);
  assert.equal(seen.events.at(-1), 'app is stopped');
});

test('a command that cannot start still stops the app', async () => {
  const { seen, parts } = fakes();
  parts.runCommand = async () => {
    throw Object.assign(new Error('no such program'), { code: 'ENOENT' });
  };
  assert.equal(await run(usual, parts), 70);
  assert.equal(seen.events.at(-1), 'app is stopped');
  assert.match(seen.said.join('\n'), /ENOENT/);
});

test('the published app starts as in the browser tests, with no database and its own log folder', async () => {
  const { seen, parts } = fakes();
  await run(usual, parts);
  const [{ args, env }] = seen.starts;
  const folder = resolve('published');
  assert.deepEqual(args, [join(folder, 'OLMCP.Server.dll'), '--contentRoot', folder]);
  assert.equal(env.ASPNETCORE_ENVIRONMENT, 'Production');
  assert.equal(env.ASPNETCORE_URLS, 'https://127.0.0.1:7218');
  assert.equal(
    env.ConnectionStrings__AppDb,
    'Server=127.0.0.1,1;Database=no-such-database;Integrated Security=true;Connect Timeout=2',
  );
  assert.equal(env.Logs__Folder, join(seen.temporary, 'logs'));
  assert.ok(seen.temporary.startsWith(tmpdir()));
  assert.equal(existsSync(seen.temporary), false, 'the temporary folder is removed');
});

// A real command beside a stand-in app, in a process of its own, so that its console can be read.
function runBeside(args) {
  const source = `
    import { run, runCommand } from ${JSON.stringify(module.href)};
    let finish;
    const done = new Promise((resolve) => (finish = resolve));
    process.exitCode = await run(${JSON.stringify(args)}, {
      answers: async () => false,
      certificate: () => '',
      startApp: () => ({ done, kill: () => finish({ code: null }) }),
      readPage: async () => (${JSON.stringify(page)}),
      runCommand,
    });
  `;
  return spawnSync(process.execPath, ['--input-type=module', '-e', source], { encoding: 'utf8', timeout: 60_000 });
}

// The word is put together by the command, so it is in no argument.
const speaks = "console.log(['plan','ted'].join('')); console.error(['ha','lf'].join('')); process.exitCode = 4";

test('with --log the output of the command goes to the file and none of it to the console', () => {
  const log = join(scratch, 'run.log');
  const done = runBeside(['published', '--log', log, '--', process.execPath, '-e', speaks]);
  assert.equal(done.status, 4, done.stderr);
  const written = readFileSync(log, 'utf8');
  assert.match(written, /planted/);
  assert.match(written, /half/);
  assert.doesNotMatch(done.stdout + done.stderr, /planted|half/);
});

test('without --log the output of the command goes to the console', () => {
  const done = runBeside(['published', '--', process.execPath, '-e', speaks]);
  assert.equal(done.status, 4, done.stderr);
  assert.match(done.stdout, /planted/);
  assert.match(done.stderr, /half/);
});

test('a program that does not exist ends with 70', () => {
  const done = runBeside(['published', '--', 'no-such-program-for-this-test']);
  assert.equal(done.status, 70, done.stderr);
  assert.match(done.stderr, /ENOENT/);
});

test('the certificate check is never switched off', () => {
  assert.doesNotMatch(readFileSync(module, 'utf8'), /rejectUnauthorized|NODE_TLS_REJECT_UNAUTHORIZED/);
});
