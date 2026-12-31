// "rejected" is every other "no" from the server, such as a wrong field or a save conflict.
export type ApiErrorKind = 'unreachable' | 'too-slow' | 'refused' | 'not-found' | 'rejected' | 'server' | 'wrong-shape';

interface ErrorDetails {
  status?: number;
  title?: string | undefined;
  detail?: string | undefined;
  fieldErrors?: Record<string, string[]>;
  cause?: unknown;
}

export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly title: string | undefined;
  readonly detail: string | undefined;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;

  constructor(kind: ApiErrorKind, { status, title, detail, fieldErrors = {}, cause }: ErrorDetails = {}) {
    super(kind, { cause });
    this.kind = kind;
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

function kindOf(status: number): ApiErrorKind {
  if (status === 401 || status === 403) return 'refused';
  if (status === 404) return 'not-found';
  return status >= 500 ? 'server' : 'rejected';
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOf = (value: unknown) => (typeof value === 'string' ? value : undefined);

const isTextList = (entry: [string, unknown]): entry is [string, string[]] =>
  Array.isArray(entry[1]) && entry[1].every((item) => typeof item === 'string');

// The error for an answer that says no. The body is the server's problem details, when it sent them.
export function answerError(status: number, body: unknown): ApiError {
  const problem = isObject(body) ? body : {};
  return new ApiError(kindOf(status), {
    status,
    title: textOf(problem['title']),
    detail: textOf(problem['detail']),
    fieldErrors: isObject(problem['errors'])
      ? Object.fromEntries(Object.entries(problem['errors']).filter(isTextList))
      : {},
  });
}
