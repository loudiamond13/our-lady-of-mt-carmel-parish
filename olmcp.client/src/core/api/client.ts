import { answerError, ApiError } from './errors';

export interface CallOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /** False for the calls of the sign-in refresh itself. A refused one would wait for the refresh it is part of. */
  refresh?: boolean;
}

// Throws when the answer has another shape.
export type Read<T> = (value: unknown) => T;

export type RequestStep = (request: Request) => Request | Promise<Request>;
export type ResponseStep = (response: Response) => void | Promise<void>;
// Says whether the sign-in works again.
export type SignInRefresh = () => Promise<boolean>;

const BASE_ADDRESS = '/api/v1';
// D-286.
const TIME_LIMIT = 15_000;
// One slash, then anything but a second slash or backslash. So no scheme and no other site.
const OWN_PATH = /^\/(?![/\\])/;

// Waits for the promise, but no longer than the signal allows.
function until<T>(promise: Promise<T>, stop: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const giveUp = () => reject(new Error('stopped', { cause: stop.reason }));
    // Followed first, so a failure that comes later is never left unhandled.
    void promise.then(resolve, reject).finally(() => stop.removeEventListener('abort', giveUp));
    if (stop.aborted) giveUp();
    else stop.addEventListener('abort', giveUp);
  });
}

// One refresh at a time, shared by every call that was refused.
function sharedRefresh(refresh: SignInRefresh) {
  let running: Promise<boolean> | undefined;
  let ended = 0;
  let works = false;

  // It has its own time limit, so one that hangs does not block the later ones.
  async function start() {
    const limit = AbortSignal.timeout(TIME_LIMIT);
    try {
      works = await until(refresh(), limit);
    } catch (cause) {
      throw limit.aborted ? new ApiError('too-slow', { cause }) : cause;
    }
    ended += 1;
    return works;
  }

  return {
    // Taken when a call goes out.
    mark: () => ended,
    // A refresh that ended after the call went out covers that call too.
    after(mark: number): Promise<boolean> {
      if (mark !== ended) return Promise.resolve(works);
      running ??= start().finally(() => {
        running = undefined;
      });
      return running;
    },
  };
}

export function createClient() {
  const requestSteps: RequestStep[] = [];
  const responseSteps: ResponseStep[] = [];
  let signIn: ReturnType<typeof sharedRefresh> | undefined;

  // Without "read" the answer's body is not used, and nothing is returned.
  function request<T>(path: string, options: CallOptions & { read: Read<T> }): Promise<T>;
  function request(path: string, options?: CallOptions): Promise<void>;
  async function request(
    path: string,
    { method = 'GET', body, signal, refresh = true, read }: CallOptions & { read?: Read<unknown> } = {},
  ): Promise<unknown> {
    if (!OWN_PATH.test(path)) throw new Error(`An address must start with one slash: ${path}`);

    // One limit for the whole call, a sign-in refresh and the second try included.
    const limit = AbortSignal.timeout(TIME_LIMIT);
    const stop = signal ? AbortSignal.any([signal, limit]) : limit;
    // A cancel is the caller's own wish, so the caller gets its own reason back.
    const stopped = (cause: unknown): unknown =>
      signal?.aborted ? signal.reason : new ApiError(limit.aborted ? 'too-slow' : 'unreachable', { cause });

    const headers = new Headers({ Accept: 'application/json' });
    const init: RequestInit = { method, headers, signal: stop };
    if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
      init.body = JSON.stringify(body);
    }

    const send = async () => {
      let prepared = new Request(`${BASE_ADDRESS}${path}`, init);
      for (const step of requestSteps) prepared = await step(prepared);
      const answer = await fetch(prepared).catch((cause: unknown) => {
        throw stopped(cause);
      });
      for (const step of responseSteps) await step(answer.clone());
      return answer;
    };

    const mark = signIn?.mark() ?? 0;
    let response = await send();
    if (response.status === 401 && signIn && refresh) {
      const signedIn = await until(signIn.after(mark), stop).catch((cause: unknown) => {
        throw stop.aborted ? stopped(cause) : cause;
      });
      if (signedIn) response = await send();
    }

    if (!response.ok) {
      const problem: unknown = await response.json().catch(() => undefined);
      if (stop.aborted) throw stopped(undefined);
      throw answerError(response.status, problem);
    }

    // A web page, such as "Coming soon", is no answer of the server's API.
    if (/^text\/html\b/i.test(response.headers.get('Content-Type') ?? '')) {
      throw new ApiError('wrong-shape', { status: response.status });
    }
    if (!read) return undefined;
    try {
      return read(response.status === 204 ? undefined : await response.json());
    } catch (cause) {
      if (stop.aborted) throw stopped(cause);
      throw new ApiError('wrong-shape', { status: response.status, cause });
    }
  }

  return {
    request,
    // The steps run in the order they were added, and again on a second try.
    beforeCall: (step: RequestStep) => {
      requestSteps.push(step);
    },
    afterCall: (step: ResponseStep) => {
      responseSteps.push(step);
    },
    // Without this, a 401 ends as "refused" at once.
    onSignInExpired: (refresh: SignInRefresh) => {
      signIn = sharedRefresh(refresh);
    },
  };
}

export const api = createClient();
