import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchAdminInsights, type Period } from '@components/reports/reports-api';
import { queryKeys } from '@lib/query-keys';

export const useAdminInsights = (period: Period) =>
  useQuery({
    queryKey: queryKeys.adminInsights(period),
    queryFn: ({ signal }) => fetchAdminInsights(period, signal),
    placeholderData: keepPreviousData,
  });
