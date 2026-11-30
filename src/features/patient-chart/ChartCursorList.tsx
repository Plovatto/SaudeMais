import { useQuery, type QueryKey } from '@tanstack/react-query';
import { useRef, type ReactNode } from 'react';
import {
  AnimatedList,
  Card,
  CardFooter,
  FormAlert,
  ListSkeleton,
  Loaded,
  Pagination,
  QueryError,
  Reveal,
  Swap,
} from '@components/ui';
import { groupHeader, headerBar, overline } from '@components/ui/styles';
import { useCursorPages } from '@hooks/useCursorPages';
import { cx } from '@lib/cx';
import { civilDateInSaoPaulo, formatMonth } from '@lib/date';
import { groupConsecutive } from '@lib/group';
import { errorMessage } from '@lib/messages/errors';

interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ChartCursorListProps<T> {
  patientId: string;
  scope: string;
  queryKey: (cursor: string) => QueryKey;
  queryFn: (cursor: string | undefined, signal: AbortSignal) => Promise<CursorPage<T>>;
  getKey: (item: T) => string;
  dateOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  label: string;
  pagesLabel: string;
  announcement: (page: number) => string;
  filters?: ReactNode;
  empty: ReactNode;
}

type Row<T> = { key: string; kind: 'month'; label: string } | { key: string; kind: 'item'; item: T };

const monthOf = (iso: string) => civilDateInSaoPaulo(new Date(iso)).slice(0, 7);

export function ChartCursorList<T>({
  patientId,
  scope,
  queryKey,
  queryFn,
  getKey,
  dateOf,
  renderItem,
  label,
  pagesLabel,
  announcement,
  filters,
  empty,
}: ChartCursorListProps<T>) {
  const listRef = useRef<HTMLElement>(null);
  const { page, cursor, setPage, settle } = useCursorPages(`${patientId}:${scope}`);
  const query = useQuery({
    queryKey: queryKey(cursor ?? ''),
    queryFn: ({ signal }) => queryFn(cursor, signal),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === patientId ? previous : undefined,
  });
  const totalPages = settle(query.isPlaceholderData ? undefined : query.data?.nextCursor);
  const items = query.data?.items ?? [];
  const showError = query.isError && !query.data;
  const state = showError ? 'error' : query.isSuccess && items.length === 0 ? 'empty' : 'list';
  const rows: Row<T>[] = groupConsecutive(items, (item) => monthOf(dateOf(item))).flatMap(
    ({ key, items: group }) => [
      { key: `month-${key}`, kind: 'month' as const, label: formatMonth(`${key}-15T15:00:00.000Z`) },
      ...group.map((item) => ({ key: `item-${getKey(item)}`, kind: 'item' as const, item })),
    ],
  );

  return (
    <div className="flex flex-col gap-4">
      <Card
        as="section"
        ref={listRef}
        tabIndex={-1}
        variant="plain"
        aria-label={label}
        aria-busy={query.isPending || query.isPlaceholderData}
        className="flex flex-col overflow-hidden focus:outline-none"
      >
        {filters && (
          <div className={cx(headerBar, 'border-border flex-wrap border-b py-2.5')}>
            <div className="min-w-0 flex-1">{filters}</div>
          </div>
        )}
        <Loaded when={!query.isPending} fallback={<ListSkeleton />}>
          <Swap state={state}>
            {showError ? (
              <QueryError error={query.error} onRetry={() => void query.refetch()} padded />
            ) : items.length === 0 ? (
              empty
            ) : (
              <div
                className={cx(
                  'transition-opacity duration-(--duration-base)',
                  query.isPlaceholderData && 'opacity-60',
                )}
              >
                <AnimatedList
                  items={rows}
                  getKey={(row) => row.key}
                  className="divide-border divide-y"
                  renderItem={(row) =>
                    row.kind === 'month' ? (
                      <h3 className={cx(groupHeader, overline)}>{row.label}</h3>
                    ) : (
                      renderItem(row.item)
                    )
                  }
                />
                <CardFooter>
                  <Pagination
                    label={pagesLabel}
                    page={page}
                    totalPages={totalPages}
                    onPageChange={(next) => {
                      setPage(next);
                      listRef.current?.focus({ preventScroll: true });
                    }}
                  />
                </CardFooter>
              </div>
            )}
          </Swap>
        </Loaded>
      </Card>
      <p aria-live="polite" className="sr-only">
        {state === 'list' ? announcement(page) : ''}
      </p>
      <Reveal value={query.isError && query.data !== undefined && errorMessage(query.error)}>
        {(message) => <FormAlert>{message}</FormAlert>}
      </Reveal>
    </div>
  );
}
