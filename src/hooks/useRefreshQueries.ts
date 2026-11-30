import { useQueryClient, type QueryKey } from '@tanstack/react-query';

export function useRefreshQueries(keys: readonly QueryKey[]) {
  const queryClient = useQueryClient();
  return () => Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
