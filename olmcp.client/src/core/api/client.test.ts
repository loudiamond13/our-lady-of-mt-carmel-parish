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

  // The "Coming soon" lock and the page of the app answer 200 with a web page.
  test.each(['text/html', 'text/html; charset=utf-8'])(
    'a web page (%s) in place of an answer is no success',
    async (type) => {
      answers(() => new Response('<h1>Coming soon</h1>', { headers: { 'Content-Type': type } }));

      const error = await failure(createClient().request('/things', { method: 'DELETE' }));

      expect(error).toMatchObject({ kind: 'wrong-shape', status: 200 });
    },
  );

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

// A promise that the test settles itself.
function held<T>() {
  let settle!: (value: T) => void;
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return { promise, settle };
}

const expired = () => json({ title: 'Sign-in expired' }, 401);

// The server refuses every call until the refresh has run.
function expiredSignIn() {
  let signedIn = false;
  answers(() => (signedIn ? json(['Ana']) : expired()));
  return vi.fn<() => Promise<boolean>>(() => {
    signedIn = true;
    return Promise.resolve(true);
  });
}

describe('steps around a call', () => {
  test('steps before a call change the request, in the order they were added', async () => {
    answers(() => json(['Ana']));
    const client = createClient();
    client.beforeCall((request) => {
      request.headers.append('X-Step', 'first');
      return request;
    });
    client.beforeCall((request) => {
      const headers = new Headers(request.headers);
      headers.append('X-Step', 'second');
      return Promise.resolve(new Request(request, { headers }));
    });

    await client.request('/things', { read: readNames });

    expect(sent()[0]?.headers.get('X-Step')).toBe('first, second');
  });

  test('steps after a call see the answer, in the same order, and may read it', async () => {
    answers(() => json(['Ana']));
    const seen: unknown[] = [];
    const client = createClient();
    client.afterCall(async (response) => {
      seen.push('first', response.status, await response.json());
    });
    client.afterCall(async (response) => {
      seen.push('second', await response.json());
    });

    await expect(client.request('/things', { read: readNames })).resolves.toEqual(['Ana']);

    expect(seen).toEqual(['first', 200, ['Ana'], 'second', ['Ana']]);
  });
});

describe('sign-in refresh', () => {
  test('without a refresh, a 401 ends as "refused" at once', async () => {
    answers(expired);

    const error = await failure(createClient().request('/things'));

    expect(error).toMatchObject({ kind: 'refused', status: 401 });
    expect(server).toHaveBeenCalledTimes(1);
  });

  test('a 403 asks for no refresh', async () => {
    answers(() => json({}, 403));
    const refresh = vi.fn<() => Promise<boolean>>();
    const client = createClient();
    client.onSignInExpired(refresh);

    const error = await failure(client.request('/things'));

    expect(error).toMatchObject({ kind: 'refused', status: 403 });
    expect(refresh).not.toHaveBeenCalled();
  });

  test('a 401 runs the refresh once and sends the call once more, with the steps run again', async () => {
    const refresh = expiredSignIn();
    const client = createClient();
    client.onSignInExpired(refresh);
    let tries = 0;
    client.beforeCall((request) => {
      tries += 1;
      request.headers.set('X-Try', String(tries));
      return request;
    });

    await expect(client.request('/things', { method: 'PUT', body: { a: 1 }, read: readNames })).resolves.toEqual([
      'Ana',
    ]);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(sent().map((request) => request.headers.get('X-Try'))).toEqual(['1', '2']);
    await expect(sent()[1]?.json()).resolves.toEqual({ a: 1 });
  });

  test('when the refresh says no, the call ends as "refused" and is not sent again', async () => {
    answers(expired);
    const refresh = vi.fn<() => Promise<boolean>>(() => Promise.resolve(false));
    const client = createClient();
    client.onSignInExpired(refresh);

    const error = await failure(client.request('/things'));

    expect(error).toMatchObject({ kind: 'refused', title: 'Sign-in expired' });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(server).toHaveBeenCalledTimes(1);
  });

  // Its own call would otherwise wait for the refresh that it is part of.
  test('a refresh that is itself refused ends the call as "refused" at once', async () => {
    answers(expired);
    const client = createClient();
    const refresh = vi.fn<() => Promise<boolean>>(async () => {
      await client.request('/refresh', { method: 'POST', refresh: false });
      return true;
    });
    client.onSignInExpired(refresh);

    const error = await failure(client.request('/things'));

    expect(error).toMatchObject({ kind: 'refused', status: 401 });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(server).toHaveBeenCalledTimes(2);
  }, 3000);

  test('a second 401 after the refresh ends as "refused", with no loop', async () => {
    answers(expired);
    const refresh = vi.fn<() => Promise<boolean>>(() => Promise.resolve(true));
    const client = createClient();
    client.onSignInExpired(refresh);

    const error = await failure(client.request('/things'));

    expect(error).toMatchObject({ kind: 'refused', status: 401 });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(server).toHaveBeenCalledTimes(2);
  });

  test('three calls refused at the same time share one refresh', async () => {
    const signIn = expiredSignIn();
    const gate = held<null>();
    const refresh = vi.fn<() => Promise<boolean>>(async () => {
      await gate.promise;
      return signIn();
    });
    const client = createClient();
    client.onSignInExpired(refresh);

    const calls = ['/a', '/b', '/c'].map((path) => client.request(path, { read: readNames }));
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    gate.settle(null);

    await expect(Promise.all(calls)).resolves.toEqual([['Ana'], ['Ana'], ['Ana']]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(server).toHaveBeenCalledTimes(6);
  });

  test('a refusal that arrives after the refresh has ended does not start a second one', async () => {
    const refresh = expiredSignIn();
    const slow = held<Response>();
    server.mockImplementationOnce(() => slow.promise);
    const client = createClient();
    client.onSignInExpired(refresh);

    const first = client.request('/slow', { read: readNames });
    await client.request('/quick', { read: readNames });
    slow.settle(expired());

    await expect(first).resolves.toEqual(['Ana']);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  test('a later expiry starts a new refresh', async () => {
    answers(expired);
    const refresh = vi.fn<() => Promise<boolean>>(() => Promise.resolve(true));
    const client = createClient();
    client.onSignInExpired(refresh);

    await failure(client.request('/things'));
    await failure(client.request('/things'));

    expect(refresh).toHaveBeenCalledTimes(2);
  });

  test('a refresh that fails gives its own error, and the next expiry tries again', async () => {
    answers(expired);
    const broken = new ApiError('unreachable');
    const refresh = vi.fn<() => Promise<boolean>>(() => Promise.reject(broken));
    const client = createClient();
    client.onSignInExpired(refresh);

    await expect(failure(client.request('/things'))).resolves.toBe(broken);
    await expect(failure(client.request('/things'))).resolves.toBe(broken);

    expect(refresh).toHaveBeenCalledTimes(2);
  });

  test('a refresh that does not end leaves the call "too slow", and the next one tries again', async () => {
    fakeClock();
    answers(expired);
    const refresh = vi.fn<() => Promise<boolean>>(() => held<boolean>().promise);
    const client = createClient();
    client.onSignInExpired(refresh);

    const first = failure(client.request('/things'));
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(first).resolves.toMatchObject({ kind: 'too-slow' });

    const second = failure(client.request('/things'));
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(second).resolves.toMatchObject({ kind: 'too-slow' });
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  test('a cancel while the refresh runs stops that call only', async () => {
    const signIn = expiredSignIn();
    const gate = held<null>();
    const refresh = vi.fn<() => Promise<boolean>>(async () => {
      await gate.promise;
      return signIn();
    });
    const client = createClient();
    client.onSignInExpired(refresh);
    const caller = new AbortController();

    const cancelled = failure(client.request('/a', { signal: caller.signal }));
    const kept = client.request('/b', { read: readNames });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    caller.abort();
    await expect(cancelled).resolves.toBe(caller.signal.reason);
    gate.settle(null);

    await expect(kept).resolves.toEqual(['Ana']);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
