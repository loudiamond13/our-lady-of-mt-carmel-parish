import { answerError, ApiError } from './errors';

export interface CallOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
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

// Without "read" the answer's body is not used, and nothing is returned.
function request<T>(path: string, options: CallOptions & { read: Read<T> }): Promise<T>;
function request(path: string, options?: CallOptions): Promise<void>;
async function request(
  path: string,
  { method = 'GET', body, signal, read }: CallOptions & { read?: Read<unknown> } = {},
): Promise<unknown> {
  if (!OWN_PATH.test(path)) throw new Error(`An address must start with one slash: ${path}`);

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

  let response: Response;
  try {
    response = await fetch(new Request(`${BASE_ADDRESS}${path}`, init));
  } catch (cause) {
    throw stopped(cause);
  }

  if (!response.ok) {
    const problem: unknown = await response.json().catch(() => undefined);
    if (stop.aborted) throw stopped(undefined);
    throw answerError(response.status, problem);
  }

  if (!read) return undefined;
  try {
    return read(response.status === 204 ? undefined : await response.json());
  } catch (cause) {
    if (stop.aborted) throw stopped(cause);
    throw new ApiError('wrong-shape', { status: response.status, cause });
  }
}

export function createClient() {
  // Not built yet.
  return {
    request,
    beforeCall: (_step: RequestStep): void => {},
    afterCall: (_step: ResponseStep): void => {},
    onSignInExpired: (_refresh: SignInRefresh): void => {},
  };
}

export const api = createClient();
