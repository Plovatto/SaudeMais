import { keepPreviousData, useQuery, type QueryKey } from '@tanstack/react-query';
import { Fragment, type ReactNode } from 'react';
import { CardFooter, ListSkeleton, Pagination, QueryError, Reveal, Swap } from '@components/ui';
import { useClampedPage, usePageParam } from '@hooks/usePageParam';
import { useSettledKey } from '@hooks/useSettledKey';
import type { Page } from '@lib/api/page';
import type { MessageOverrides } from '@lib/messages/errors';

export interface PagedListProps<T> {
  param: string;
  label: string;
  queryKey: QueryKey;
  load: (page: number, signal: AbortSignal) => Promise<Page<T>>;
  messages: MessageOverrides;
  children: (items: readonly T[]) => ReactNode;
}

export function PagedList<T>({ param, label, queryKey, load, messages, children }: PagedListProps<T>) {
  const [page, setPage] = usePageParam(param);
  const query = useQuery({
    queryKey: [...queryKey, page],
    queryFn: ({ signal }) => load(page, signal),
    placeholderData: keepPreviousData,
  });
  const { lastPage, outOfRange } = useClampedPage(page, setPage, query.data);
  const shownPage = useSettledKey(JSON.stringify([...queryKey, page]), !query.isPlaceholderData);

  return (
    <>
      <Swap state={query.isPending ? 'loading' : query.isError ? 'error' : 'ready'}>
        {query.isPending && <ListSkeleton />}
        {query.isError && (
          <QueryError padded error={query.error} messages={messages} onRetry={() => void query.refetch()} />
        )}
        {query.data && !outOfRange && (
          <Swap state={shownPage} sequential>
            <Fragment key={shownPage}>{children(query.data.items)}</Fragment>
          </Swap>
        )}
      </Swap>
      <Reveal value={query.data && query.data.total > 0 ? true : null}>
        {() => (
          <CardFooter>
            <Pagination
              label={label}
              page={page}
              totalPages={lastPage}
              onPageChange={(next) => setPage(next)}
            />
          </CardFooter>
        )}
      </Reveal>
    </>
  );
}
