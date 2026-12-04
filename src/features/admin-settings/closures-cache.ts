import type { QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@lib/query-keys';

export const refreshAfterCancellations = (queryClient: QueryClient) =>
  Promise.all(
    [
      queryKeys.adminHome,
      queryKeys.adminReports,
      queryKeys.adminInsightsAll,
      queryKeys.adminOperationsAll,
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
