// Waits for the answer of `/health` (D-306). The log is public, so a wait gives one of a few fixed
// words, and no address or error text.
import { get as httpsGet } from 'node:https';
import { setTimeout as pause } from 'node:timers/promises';

// The exact answers of `HealthResponse.cs`.
const healthyBody = '{"app":"ok","database":"ok"}';
const noDatabaseBody = '{"app":"ok","database":"unavailable"}';
const forHealth = 120_000;
const forDown = 30_000;
const oneRequest = 10_000;
const between = 3_000;
// The last request starts this long before the end.
const lastAsk = 1_000;
const longestBody = 1_000;
const certificateCode = /CERT|CRL|ISSUER|SIGNATURE|INVALID_CA|INVALID_PURPOSE|PATH_LENGTH|HOSTNAME_MISMATCH/;

export class AddressError extends Error {}

export function healthAddress(address) {
  let url;
  try {
    url = new URL('/health', address);
  } catch {
    // The error of the system holds the address.
  }
  if (url?.protocol !== 'https:') throw new AddressError('The address of the website must start with https.');
  return url;
}

// One request. A redirect is not followed, and the certificate is always checked.
export function readAnswer(url, { timeout, stop, get = httpsGet }) {
  return new Promise((answered, failed) => {
    const limit = AbortSignal.timeout(timeout);
    const signal = stop ? AbortSignal.any([limit, stop]) : limit;
    const request = get(url, { rejectUnauthorized: true, agent: false, signal }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (part) => {
        if (body.length <= longestBody) body += part.slice(0, longestBody + 1);
      });
      response.on('end', () => answered({ status: response.statusCode, body }));
      response.on('error', failed);
      // Without an end before it, the answer was cut off.
      response.on('close', () => failed(new Error('cut off')));
    });
    request.on('error', failed);
  });
}

const isHealthy = ({ status, body }) => status === 200 && body === healthyBody;
// The app's own 503 says that it still runs, without its database.
const isDown = ({ status, body }) => status === 503 && body !== healthyBody && body !== noDatabaseBody;

const machine = {
  now: () => performance.now(),
  sleep: (ms, stop) => pause(ms, undefined, { signal: stop }),
  request: readAnswer,
};

// Gives `done` when a wanted answer arrives in time, or else a word for what was seen last.
async function waitFor(address, { limit, wanted, done }, replaced) {
  const url = healthAddress(address);
  const { now, sleep, request, stop } = { ...machine, ...replaced };
  const deadline = now() + limit;
  let word = 'no answer';
  for (;;) {
    const left = deadline - now();
    if (left <= 0 || stop?.aborted) return word;
    const timeout = Math.min(oneRequest, left);
    try {
      const answer = await request(url, { timeout, stop });
      if (now() > deadline) return word;
      if (wanted(answer)) return done;
      word = isHealthy(answer) ? 'healthy' : 'not healthy';
    } catch (error) {
      if (certificateCode.test(error.code)) word = 'certificate not accepted';
      // A request that got less than its full time says nothing new.
      else if (timeout === oneRequest) word = 'no answer';
    }
    const rest = deadline - now();
    if (rest > 0 && !stop?.aborted) {
      // Only a stop can end a pause early, and the next turn sees it.
      await sleep(Math.min(between, rest > lastAsk ? rest - lastAsk : rest), stop).catch(() => {});
    }
  }
}

export const waitForHealth = (address, replaced) =>
  waitFor(address, { limit: forHealth, wanted: isHealthy, done: 'healthy' }, replaced);

// The offline page answers 503, so this shows that the app is really stopped.
export const waitForDown = (address, replaced) =>
  waitFor(address, { limit: forDown, wanted: isDown, done: 'down' }, replaced);
