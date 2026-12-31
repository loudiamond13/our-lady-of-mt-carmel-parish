import { QueryClient, type QueryFunctionContext, type QueryKey } from '@tanstack/react-query';

// D-266: nothing is tried again by itself, and nothing waits unseen for the connection.
// 'always' and no retry also keep off a fault of this version (TanStack/query 12950).
const once = { retry: false, networkMode: 'always' } as const;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { ...once, refetchOnWindowFocus: false, retryOnMount: false },
    mutations: once,
  },
});

/** What a service that only reads gives. A save does not fit, nor `select` or `initialData` (D-322). */
export interface ReadingQuery<T = unknown> {
  readonly queryKey: QueryKey;
  readonly queryFn: (context: QueryFunctionContext) => Promise<T>;
  readonly staleTime?: number;
  readonly mutationFn?: never;
  readonly select?: never;
  readonly initialData?: never;
  readonly persister?: never;
}

/** Reads before a page asks. It says nothing when it fails: the page reads for itself then. */
export function readEarly(query: ReadingQuery) {
  const key = { queryKey: query.queryKey, exact: true };
  // What a page shows is read by that page alone, so a passing pointer never tries again for it (D-266).
  if (queryClient.getQueryCache().find(key)?.getObserversCount()) return;
  queryClient.query(query).catch(() => {
    // A stored failure would keep the next page from reading (retryOnMount). Data from before stays.
    queryClient.removeQueries({
      ...key,
      predicate: (stored) => stored.getObserversCount() === 0 && stored.state.data === undefined,
    });
  });
}
