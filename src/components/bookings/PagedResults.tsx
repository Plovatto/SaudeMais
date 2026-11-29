import type { UseQueryResult } from '@tanstack/react-query';
import { Fragment, type ReactNode, type RefObject } from 'react';
import { Card, CardFooter, Loaded, Pagination, QueryError, Skeleton } from '@components/ui';
import type { PageMeta } from '@hooks/usePageParam';
import { cx } from '@lib/cx';

interface PagedList<Item> {
  query: UseQueryResult<PageMeta>;
  items: Item[] | undefined;
  page: number;
  lastPage: number;
  setPage: (page: number) => void;
}

export interface PagedResultsProps<Item> {
  list: PagedList<Item>;
  found: (total: number) => string;
  resultsRef: RefObject<HTMLParagraphElement | null>;
  empty: ReactNode;
  children: (items: Item[]) => ReactNode;
  footer?: ReactNode;
  bare?: boolean;
  listLabel?: string;
}

export function PagedResults<Item>({
  list: { query, items, page, lastPage, setPage },
  found,
  resultsRef,
  empty,
  children,
  footer,
  bare = false,
  listLabel,
}: PagedResultsProps<Item>) {
  const total = items && query.data ? query.data.total : 0;
  const pagination = <Pagination page={page} totalPages={lastPage} onPageChange={(next) => setPage(next)} />;

  return (
    <>
      <p
        ref={resultsRef}
        tabIndex={-1}
        aria-live="polite"
        className={cx('text-text-secondary text-sm focus-visible:outline-none', total === 0 && 'sr-only')}
      >
        {total > 0 ? found(total) : null}
      </p>
      <Loaded
        when={!query.isPending}
        fallback={
          <div aria-busy="true" className="grid gap-3 lg:grid-cols-2">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-24" />
            ))}
          </div>
        }
        className="flex flex-col gap-[inherit]"
      >
        {query.isError && <QueryError error={query.error} onRetry={() => void query.refetch()} />}
        {items?.length === 0 && (bare ? empty : <Card>{empty}</Card>)}
        {items && items.length > 0 && (
          <>
            {listLabel ? (
              <Card variant="plain" className="overflow-hidden">
                <section aria-label={listLabel}>
                  <Fragment key={page}>{children(items)}</Fragment>
                </section>
                <CardFooter>{pagination}</CardFooter>
              </Card>
            ) : (
              <Card className="overflow-hidden p-0">
                <div className={bare ? undefined : 'p-4 sm:p-6'}>
                  <Fragment key={page}>{children(items)}</Fragment>
                </div>
                <CardFooter>{pagination}</CardFooter>
              </Card>
            )}
            {footer}
          </>
        )}
      </Loaded>
    </>
  );
}
