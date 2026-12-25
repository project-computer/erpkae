import { QueryClient } from '@tanstack/react-query';

/**
 * One query client for the console. Server data is cached per module query key;
 * auth changes clear the cache because API responses depend on the caller's role.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
