import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuHistory } from 'react-icons/lu';
import {
  AnimatedList,
  Card,
  CardFooter,
  EmptyState,
  FormAlert,
  ListSkeleton,
  Loaded,
  Pagination,
  QueryError,
  Reveal,
  Swap,
} from '@components/ui';
import { groupHeader, overline } from '@components/ui/styles';
import { useCursorPages } from '@hooks/useCursorPages';
import { cx } from '@lib/cx';
import { civilDateInSaoPaulo, formatMonth } from '@lib/date';
import { groupConsecutive } from '@lib/group';
import { errorMessage } from '@lib/messages/errors';
import { queryKeys } from '@lib/query-keys';
import { fetchPatientTimeline, type TimelineEntry } from './chart-api';
import { TimelineItem } from './TimelineItem';

type Row =
  { key: string; kind: 'month'; label: string } | { key: string; kind: 'entry'; entry: TimelineEntry };

const monthOf = (entry: TimelineEntry) => civilDateInSaoPaulo(new Date(entry.at)).slice(0, 7);

function rowsOf(entries: readonly TimelineEntry[]): Row[] {
  return groupConsecutive(entries, monthOf).flatMap(({ key, items }) => [
    { key: `month-${key}`, kind: 'month' as const, label: formatMonth(`${key}-15T15:00:00.000Z`) },
    ...items.map((entry) => ({ key: `entry-${entry.type}-${entry.id}`, kind: 'entry' as const, entry })),
  ]);
}

export function PatientTimeline({ patientId }: { patientId: string }) {
  const { t } = useTranslation('patientChart');
  const listRef = useRef<HTMLElement>(null);
  const { page, cursor, setPage, settle } = useCursorPages(patientId);
  const query = useQuery({
    queryKey: queryKeys.doctor.patientTimeline(patientId, cursor ?? ''),
    queryFn: ({ signal }) => fetchPatientTimeline(patientId, cursor, signal),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === patientId ? previous : undefined,
  });
  const totalPages = settle(query.isPlaceholderData ? undefined : query.data?.nextCursor);
  const entries = query.data?.items ?? [];
  const showError = query.isError && !query.data;
  const state = showError ? 'error' : query.isSuccess && entries.length === 0 ? 'empty' : 'list';

  return (
    <Loaded
      when={!query.isPending}
      fallback={
        <Card variant="plain" aria-busy="true">
          <ListSkeleton />
        </Card>
      }
    >
      <Swap state={state}>
        {showError ? (
          <Card>
            <QueryError error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : entries.length === 0 ? (
          <Card>
            <EmptyState
              icon={<LuHistory />}
              title={t('timeline.emptyTitle')}
              description={t('timeline.emptyText')}
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            <Card
              as="section"
              ref={listRef}
              tabIndex={-1}
              variant="plain"
              aria-label={t('timeline.label')}
              aria-busy={query.isPlaceholderData}
              className={cx(
                'overflow-hidden transition-opacity duration-(--duration-base) focus:outline-none',
                query.isPlaceholderData && 'opacity-60',
              )}
            >
              <AnimatedList
                items={rowsOf(entries)}
                getKey={(row) => row.key}
                className="divide-border divide-y"
                renderItem={(row) =>
                  row.kind === 'month' ? (
                    <h3 className={cx(groupHeader, overline)}>{row.label}</h3>
                  ) : (
                    <TimelineItem entry={row.entry} />
                  )
                }
              />
              <CardFooter>
                <Pagination
                  label={t('timeline.pages')}
                  page={page}
                  totalPages={totalPages}
                  onPageChange={(next) => {
                    setPage(next);
                    listRef.current?.focus({ preventScroll: true });
                  }}
                />
              </CardFooter>
            </Card>
            <p aria-live="polite" className="sr-only">
              {t('timeline.pageAnnouncement', { page })}
            </p>
            <Reveal value={query.isError && query.data !== undefined && errorMessage(query.error)}>
              {(message) => <FormAlert>{message}</FormAlert>}
            </Reveal>
          </div>
        )}
      </Swap>
    </Loaded>
  );
}
