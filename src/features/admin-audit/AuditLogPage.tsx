import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuHistory, LuSearchX } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import { PeriodControls } from '@components/reports/PeriodControls';
import { PERIOD_PRESETS, preset, type PeriodConfig } from '@components/reports/report-periods';
import { usePeriod } from '@components/reports/usePeriod';
import {
  Card,
  CardFooter,
  EmptyState,
  FormAlert,
  ListRow,
  ListSkeleton,
  Loaded,
  Pagination,
  QueryError,
  Reveal,
  Dropdown,
  type DropdownOption,
  stagger,
  Swap,
} from '@components/ui';
import { groupHeader } from '@components/ui/styles';
import { usePageParam } from '@hooks/usePageParam';
import { useSearchParam } from '@hooks/useSearchParam';
import { ApiError } from '@lib/api/api-error';
import { cx } from '@lib/cx';
import { addDays, civilDateInSaoPaulo, formatLongDay, formatTime, todayInSaoPaulo } from '@lib/date';
import { errorMessage } from '@lib/messages/errors';
import { groupConsecutive } from '@lib/group';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import { queryKeys } from '@lib/query-keys';
import { fetchAuditLogs, type AuditFilters, type AuditLog } from './audit-api';
import {
  actionLabel,
  actionsOf,
  actorName,
  AUDIT_AREAS,
  ACTION_LABELS,
  ENTITY_LABELS,
  isAuditAction,
  subjectOfEntry,
} from './audit-catalog';
import { AuditAreaIcon } from './AuditAreaIcon';
import { AuditEntryDrawer } from './AuditEntryDrawer';

type AuditPreset = 'tudo' | 'hoje' | '7' | '30';

const lastDays = (days: number) => (today: string) => ({ from: addDays(today, 1 - days), to: today });

const AUDIT_DAYS_BACK = 1825;

const presetLabel = (value: AuditPreset) => () =>
  PERIOD_PRESETS.find((option) => option.value === value)?.label ?? value;

const AUDIT_PERIODS: PeriodConfig<AuditPreset> = liveLabels<
  'outOfRange',
  Omit<PeriodConfig<AuditPreset>, 'outOfRange'>
>(
  {
    presets: [
      preset(
        'tudo',
        () => i18n.t('audit:period.all'),
        () => ({ from: '', to: '' }),
      ),
      preset('hoje', presetLabel('hoje'), lastDays(1)),
      preset('7', presetLabel('7'), lastDays(7)),
      preset('30', presetLabel('30'), lastDays(30)),
    ],
    fallback: 'tudo',
    tieOrder: ['hoje', '7', '30', 'tudo'],
    limits: (today = todayInSaoPaulo()) => ({ min: addDays(today, -AUDIT_DAYS_BACK), max: today }),
    maxDays: AUDIT_DAYS_BACK + 1,
  },
  ['outOfRange'],
  () => i18n.t('audit:period.outOfRange', { days: AUDIT_DAYS_BACK }),
);

const NO_ERRORS = {};

function dayLabel(day: string): string {
  const today = todayInSaoPaulo();
  if (day === today) return i18n.t('audit:page.today');
  if (day === addDays(today, -1)) return i18n.t('audit:page.yesterday');
  return formatLongDay(`${day}T15:00:00.000Z`);
}

const dayOf = (entry: AuditLog) => civilDateInSaoPaulo(new Date(entry.createdAt));

function AuditRow({ entry, onOpen }: { entry: AuditLog; onOpen: (entry: AuditLog) => void }) {
  const subject = subjectOfEntry(entry);
  return (
    <ListRow
      onClick={() => onOpen(entry)}
      aria-haspopup="dialog"
      className="cursor-pointer"
      leading={<AuditAreaIcon action={entry.action} />}
      title={subject ? `${actionLabel(entry.action)}: ${subject}` : actionLabel(entry.action)}
      meta={
        <>
          {actorName(entry)} · <time dateTime={entry.createdAt}>{formatTime(entry.createdAt)}</time>
        </>
      }
    />
  );
}

function AuditDay({
  day,
  entries,
  onOpen,
}: {
  day: string;
  entries: AuditLog[];
  onOpen: (entry: AuditLog) => void;
}) {
  const headingId = useId();
  return (
    <div className="border-border border-t first:border-t-0">
      <h2 id={headingId} className={cx(groupHeader, 'text-text-muted text-xs font-semibold')}>
        {dayLabel(day)}
      </h2>
      <ul aria-labelledby={headingId} className="divide-border divide-y">
        {entries.map((entry, index) => (
          <li key={entry.id} className={stagger(index, 'row')}>
            <AuditRow entry={entry} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const actionOptions = (): DropdownOption[] => [
  { value: '', label: i18n.t('audit:filters.allActions') },
  ...AUDIT_AREAS.flatMap((area) =>
    actionsOf(area).map((value) => ({ value, label: ACTION_LABELS[value], group: area.label })),
  ),
];

const entityOptions = (): DropdownOption[] => [
  { value: '', label: i18n.t('audit:filters.allEntities') },
  ...Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label })),
];

function AuditFiltersCard() {
  const { t } = useTranslation('audit');
  const [action, setAction] = useSearchParam('acao');
  const [entity, setEntity] = useSearchParam('item');
  return (
    <Card className="flex flex-col gap-3 p-3 sm:flex-row lg:p-4">
      <Dropdown
        label={t('filters.action')}
        placeholder={t('filters.allActions')}
        options={actionOptions()}
        value={isAuditAction(action) ? action : ''}
        onChange={(value) => setAction(value, { replace: true })}
        className="sm:flex-1"
      />
      <Dropdown
        label={t('filters.entity')}
        placeholder={t('filters.allEntities')}
        options={entityOptions()}
        value={Object.hasOwn(ENTITY_LABELS, entity) ? entity : ''}
        onChange={(value) => setEntity(value, { replace: true })}
        className="sm:w-64"
      />
    </Card>
  );
}

function useAuditFilters(): AuditFilters {
  const { period } = usePeriod(AUDIT_PERIODS);
  const [action] = useSearchParam('acao');
  const [entity] = useSearchParam('item');
  return {
    ...period,
    action: isAuditAction(action) ? action : undefined,
    entityType: Object.hasOwn(ENTITY_LABELS, entity) ? entity : '',
  };
}

export function AuditLogPage() {
  const { t } = useTranslation('audit');
  const filters = useAuditFilters();
  const listRef = useRef<HTMLElement>(null);
  const [openId, setOpenId] = useState<string>();
  const filterKey = JSON.stringify(filters);
  const [cursors, setCursors] = useState<{ key: string; list: (string | undefined)[] }>({
    key: filterKey,
    list: [undefined],
  });
  const known = cursors.key === filterKey ? cursors.list : [undefined];
  const [requested, setPage] = usePageParam();
  const page = Math.min(requested, known.length);
  const cursor = known[page - 1];
  const query = useQuery({
    queryKey: [...queryKeys.adminAudit(filters), page, cursor ?? ''],
    queryFn: ({ signal }) => fetchAuditLogs(filters, cursor, signal),
    placeholderData: keepPreviousData,
  });
  const nextCursor = query.isPlaceholderData ? undefined : query.data?.nextCursor;
  const list = nextCursor && known.length === page ? [...known, nextCursor] : known;
  if (cursors.key !== filterKey || list !== cursors.list) setCursors({ key: filterKey, list });
  useEffect(() => {
    if (requested > page) setPage(page, { replace: true });
  }, [requested, page, setPage]);
  const entries = query.data?.items ?? [];
  const open = entries.find((entry) => entry.id === openId);
  const { error } = query;
  const fieldErrors =
    error instanceof ApiError && (error.fields['from'] || error.fields['to']) ? error.fields : undefined;
  const showError = query.isError && !query.data && !fieldErrors;
  const showEmpty = query.isSuccess && entries.length === 0;
  const listState = showError ? 'error' : showEmpty ? 'empty' : entries.length > 0 ? 'list' : 'none';
  const filtered = filters.from !== '' || filters.action !== undefined || filters.entityType !== '';

  return (
    <>
      <PageHeader title={t('page.title')} subtitle={t('page.subtitle')} />
      <div className="flex flex-col gap-4 lg:gap-5">
        <PeriodControls config={AUDIT_PERIODS} errors={fieldErrors ?? NO_ERRORS} />
        <AuditFiltersCard />
        <Loaded
          when={!query.isPending}
          className="flex flex-col gap-4 lg:gap-5"
          fallback={
            <Card variant="plain" aria-busy="true">
              <ListSkeleton />
            </Card>
          }
        >
          <Swap state={listState}>
            {showError && (
              <Card>
                <QueryError error={error} onRetry={() => void query.refetch()} />
              </Card>
            )}
            {showEmpty && (
              <Card>
                <EmptyState
                  icon={filtered ? <LuSearchX /> : <LuHistory />}
                  title={filtered ? t('empty.filteredTitle') : t('empty.title')}
                  description={filtered ? t('empty.filteredDescription') : t('empty.description')}
                />
              </Card>
            )}
            {entries.length > 0 && (
              <>
                <Card
                  as="section"
                  ref={listRef}
                  tabIndex={-1}
                  variant="plain"
                  aria-label={t('page.entries')}
                  className="overflow-hidden focus:outline-none"
                >
                  {groupConsecutive(entries, dayOf).map((group) => (
                    <AuditDay
                      key={group.key}
                      day={group.key}
                      entries={group.items}
                      onOpen={(entry) => setOpenId(entry.id)}
                    />
                  ))}
                  <CardFooter>
                    <Pagination
                      label={t('page.pages')}
                      page={page}
                      totalPages={list.length}
                      onPageChange={(next) => setPage(next)}
                    />
                  </CardFooter>
                </Card>
                <p aria-live="polite" className="sr-only">
                  {t('page.pageAnnouncement', { page })}
                </p>
                <Reveal
                  value={query.isError && query.data !== undefined && errorMessage(error)}
                  className="[--reveal-gap:--spacing(4)]"
                >
                  {(message) => <FormAlert>{message}</FormAlert>}
                </Reveal>
              </>
            )}
          </Swap>
        </Loaded>
      </div>
      <AuditEntryDrawer entry={open} onClose={() => setOpenId(undefined)} fallbackFocus={listRef} />
    </>
  );
}
