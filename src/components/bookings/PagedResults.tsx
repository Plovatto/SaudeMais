import type { UseQueryResult } from '@tanstack/react-query';
import { Fragment, type ReactNode, type RefObject } from 'react';
import { Card, CardFooter, Loaded, Pagination, QueryError, Skeleton, Swap } from '@components/ui';
import type { PageMeta } from '@hooks/usePageParam';
import { useSettledKey } from '@hooks/useSettledKey';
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
  viewKey?: string;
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
  viewKey = '',
}: PagedResultsProps<Item>) {
  const total = items && query.data ? query.data.total : 0;
  const shown = useSettledKey(`${viewKey}|${page}`, !query.isPlaceholderData);
  const foundText = useSettledKey(total > 0 ? found(total) : '', !query.isPlaceholderData);
  const view = query.isError ? 'error' : items?.length === 0 ? 'empty' : 'list';
  const pagination = <Pagination page={page} totalPages={lastPage} onPageChange={(next) => setPage(next)} />;

  return (
    <>
      <p
        ref={resultsRef}
        tabIndex={-1}
        aria-live="polite"
        className={cx('text-text-secondary text-sm focus-visible:outline-none', total === 0 && 'sr-only')}
      >
        {foundText && (
          <span key={foundText} className="motion-safe:animate-fade">
            {foundText}
          </span>
        )}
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
        <Swap state={view} sequential>
          {view === 'error' ? (
            <QueryError error={query.error} onRetry={() => void query.refetch()} />
          ) : view === 'empty' ? (
            bare ? (
              empty
            ) : (
              <Card>{empty}</Card>
            )
          ) : (
            items &&
            items.length > 0 && (
              <div className="flex flex-col gap-[inherit]">
                <Card variant="plain" className="overflow-hidden">
                  <section data-cascade aria-label={listLabel} className={bare ? undefined : 'p-4 sm:p-6'}>
                    <Swap state={shown} sequential>
                      <Fragment key={shown}>{children(items)}</Fragment>
                    </Swap>
                  </section>
                  <CardFooter>{pagination}</CardFooter>
                </Card>
                {footer}
              </div>
            )
          )}
        </Swap>
      </Loaded>
    </>
  );
}
