import { QueryClient } from '@tanstack/react-query';

// D-266: nothing is tried again by itself, and nothing waits unseen for the connection.
// 'always' and no retry also keep off a fault of this version (TanStack/query 12950).
const once = { retry: false, networkMode: 'always' } as const;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { ...once, refetchOnWindowFocus: false, retryOnMount: false },
    mutations: once,
  },
});
