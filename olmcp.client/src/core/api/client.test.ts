import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createClient } from './client';
import { ApiError } from './errors';

// The stand-in for the server. No test uses the network.
const server = vi.fn<(request: Request) => Promise<Response>>();

beforeEach(() => vi.stubGlobal('fetch', server));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  server.mockReset();
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const answers = (answer: () => Response) => server.mockImplementation(() => Promise.resolve(answer()));

// Like fetch: no answer, until the call is stopped.
const silence = ({ signal }: Request) =>
  new Promise<never>((_, reject) => {
    const stop = () => reject(new Error('stopped', { cause: signal.reason }));
    if (signal.aborted) stop();
    else signal.addEventListener('abort', stop);
  });

// The 15 seconds run on the test's own clock.
function fakeClock() {
  vi.useFakeTimers();
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((milliseconds) => {
    const limit = new AbortController();
    setTimeout(() => limit.abort(new DOMException('The time is up.', 'TimeoutError')), milliseconds);
    return limit.signal;
  });
}

const failure = (call: Promise<unknown>) =>
  call.then(
    () => expect.unreachable('the call did not fail'),
    (error: unknown) => error,
  );

function readNames(value: unknown): string[] {
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value;
  throw new Error('not a list of names');
}

const sent = () => server.mock.calls.map(([request]) => request);

describe('address and JSON', () => {
  test('a call goes to our own site under /api/v1 and returns the checked value', async () => {
    answers(() => json(['Ana']));

    await expect(createClient().request('/things?page=2', { read: readNames })).resolves.toEqual(['Ana']);

    const [request] = sent();
    expect(request?.method).toBe('GET');
    expect(request?.url).toBe(`${location.origin}/api/v1/things?page=2`);
    expect(request?.headers.get('Accept')).toBe('application/json');
    expect(request?.headers.has('Content-Type')).toBe(false);
  });

  test('a body is sent as JSON', async () => {
    answers(() => new Response(null, { status: 204 }));

    await createClient().request('/things', { method: 'POST', body: { title: 'Fiesta' } });

    const [request] = sent();
    expect(request?.method).toBe('POST');
    expect(request?.headers.get('Content-Type')).toBe('application/json');
    await expect(request?.json()).resolves.toEqual({ title: 'Fiesta' });
  });

  test.each([
    'https://elsewhere.example/things',
    '//elsewhere.example/things',
    '/\\elsewhere.example/things',
    'things',
  ])('the address %s is refused before anything is sent', async (path) => {
    await expect(createClient().request(path)).rejects.toThrow('must start with one slash');

    expect(server).not.toHaveBeenCalled();
  });

  test('an empty answer returns nothing and is no error', async () => {
    answers(() => new Response(null, { status: 204 }));

    await expect(createClient().request('/things/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});

describe('errors', () => {
  test('no connection gives "unreachable"', async () => {
    server.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await failure(createClient().request('/things'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'unreachable' });
    expect(server).toHaveBeenCalledTimes(1);
  });

  test.each([
    [401, 'refused'],
    [403, 'refused'],
    [404, 'not-found'],
    [500, 'server'],
  ])('status %i gives "%s", and the call is sent once only', async (status, kind) => {
    answers(() => json({ title: 'No' }, status));

    const error = await failure(createClient().request('/things', { read: readNames }));

    expect(error).toMatchObject({ kind, status, title: 'No' });
    expect(server).toHaveBeenCalledTimes(1);
  });

  test('problem details of a refused save become fields of the error', async () => {
    const problem = { title: 'Invalid', detail: 'Check the fields.', errors: { Title: ['A title is needed.'] } };
    answers(
      () =>
        new Response(JSON.stringify(problem), { status: 400, headers: { 'Content-Type': 'application/problem+json' } }),
    );

    const error = await failure(createClient().request('/things', { method: 'POST', body: {} }));

    expect(error).toMatchObject({ kind: 'rejected', detail: 'Check the fields.', fieldErrors: problem.errors });
  });

  test('an error page that is not JSON still gives the kind of its status', async () => {
    answers(() => new Response('<h1>Bad Gateway</h1>', { status: 502 }));

    const error = await failure(createClient().request('/things'));

    expect(error).toMatchObject({ kind: 'server', status: 502, fieldErrors: {} });
  });

  test.each([
    ['another shape', () => json({ names: [] })],
    ['a web page', () => new Response('<h1>Coming soon</h1>')],
    ['nothing where a value is expected', () => new Response(null, { status: 204 })],
  ])('an answer with %s gives "wrong shape"', async (_, answer) => {
    answers(answer);

    const error = await failure(createClient().request('/things', { read: readNames }));

    expect(error).toMatchObject({ kind: 'wrong-shape' });
  });
});

describe('time limit and cancel', () => {
  test('a call that takes longer than 15 seconds ends as "too slow"', async () => {
    fakeClock();
    server.mockImplementation(silence);
    const ended = vi.fn<() => void>();

    const result = failure(createClient().request('/things')).finally(ended);
    await vi.advanceTimersByTimeAsync(14_999);
    expect(ended).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toMatchObject({ kind: 'too-slow' });
    expect(server).toHaveBeenCalledTimes(1);
  });

  test('an answer whose body does not finish in time is "too slow", not "wrong shape"', async () => {
    fakeClock();
    server.mockImplementation(({ signal }) => {
      const body = new ReadableStream({
        start(stream) {
          signal.addEventListener('abort', () => stream.error(signal.reason));
        },
      });
      return Promise.resolve(new Response(body));
    });

    const result = failure(createClient().request('/things', { read: readNames }));
    await vi.advanceTimersByTimeAsync(15_000);

    await expect(result).resolves.toMatchObject({ kind: 'too-slow' });
  });

  test('a cancel by the caller stops the call and is not "too slow"', async () => {
    server.mockImplementation(silence);
    const caller = new AbortController();

    const result = failure(createClient().request('/things', { signal: caller.signal }));
    caller.abort();

    await expect(result).resolves.toBe(caller.signal.reason);
    await expect(result).resolves.not.toBeInstanceOf(ApiError);
    expect(sent()[0]?.signal.aborted).toBe(true);
  });
});
