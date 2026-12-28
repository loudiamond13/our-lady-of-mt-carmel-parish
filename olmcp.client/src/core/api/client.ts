export interface CallOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

// Throws when the answer has another shape.
export type Read<T> = (value: unknown) => T;

export function createClient() {
  function request<T>(path: string, options: CallOptions & { read: Read<T> }): Promise<T>;
  function request(path: string, options?: CallOptions): Promise<void>;
  // Not built yet.
  function request(_path: string, _options?: CallOptions): Promise<unknown> {
    return Promise.resolve(undefined);
  }

  return { request };
}

export const api = createClient();
