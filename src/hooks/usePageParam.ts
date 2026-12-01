import { useCallback, useEffect } from 'react';
import { PAGE_PARAM } from '@constants/areas';
import { useSearchParam, type SetOptions } from './useSearchParam';

export const RESET_PAGE = { replace: true, reset: [PAGE_PARAM] } as const;

export const resetPageAnd = (keys: readonly string[]) => ({
  ...RESET_PAGE,
  reset: [...RESET_PAGE.reset, ...keys],
});

export interface PageMeta {
  total: number;
  pageSize: number;
}

export function usePageParam(name: string = PAGE_PARAM) {
  const [raw, setRaw] = useSearchParam(name, '1');
  const page = Math.max(1, Math.trunc(Number(raw)) || 1);
  const setPage = useCallback(
    (next: number, options?: SetOptions) => setRaw(String(next), options),
    [setRaw],
  );
  return [page, setPage] as const;
}

export function useClampedPage(
  page: number,
  setPage: (next: number, options?: { replace?: boolean }) => void,
  meta: PageMeta | undefined,
) {
  const lastPage = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  const outOfRange = meta !== undefined && page > lastPage;
  useEffect(() => {
    if (outOfRange) setPage(lastPage, { replace: true });
  }, [outOfRange, lastPage, setPage]);
  return { lastPage, outOfRange };
}

export function usePagedItems<T>(items: readonly T[] | undefined, name: string, pageSize: number) {
  const [page, setPage] = usePageParam(name);
  const { lastPage } = useClampedPage(page, setPage, items && { total: items.length, pageSize });
  const current = Math.min(page, lastPage);
  const shown = items?.slice((current - 1) * pageSize, current * pageSize);
  return { page: current, setPage, lastPage, shown };
}
