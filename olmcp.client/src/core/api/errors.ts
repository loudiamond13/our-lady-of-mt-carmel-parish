export type ApiErrorKind =
  'unreachable' | 'too-slow' | 'refused' | 'not-found' | 'rejected' | 'server' | 'wrong-shape';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined = undefined;
  readonly title: string | undefined = undefined;
  readonly detail: string | undefined = undefined;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>> = {};

  constructor(kind: ApiErrorKind) {
    super(kind);
    this.kind = kind;
  }
}

// Not built yet.
export function answerError(_status: number, _body: unknown): ApiError {
  return new ApiError('unreachable');
}
