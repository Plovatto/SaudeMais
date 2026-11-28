import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { LuHistory, LuSearchX } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import { PeriodControls } from '@components/reports/PeriodControls';
import type { PeriodConfig } from '@components/reports/report-periods';
import { usePeriod } from '@components/reports/usePeriod';
import {
  Button,
  Card,
  EmptyState,
  FormAlert,
  ListRow,
  ListSkeleton,
  Loaded,
  QueryError,
  Reveal,
  Dropdown,
  type DropdownOption,
  stagger,
  Swap,
} from '@components/ui';
import { groupHeader } from '@components/ui/styles';
import { useSearchParam } from '@hooks/useSearchParam';
import { ApiError } from '@lib/api/api-error';
import { cx } from '@lib/cx';
import { addDays, civilDateInSaoPaulo, formatLongDay, formatTime, todayInSaoPaulo } from '@lib/date';
import { errorMessage } from '@lib/messages/errors.pt-BR';
import { groupConsecutive } from '@lib/group';
import { plural } from '@lib/plural';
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

const AUDIT_PERIODS: PeriodConfig<AuditPreset> = {
  presets: [
    { value: 'tudo', label: 'Tudo', period: () => ({ from: '', to: '' }) },
    { value: 'hoje', label: 'Hoje', period: lastDays(1) },
    { value: '7', label: '7 dias', period: lastDays(7) },
    { value: '30', label: '30 dias', period: lastDays(30) },
  ],
  fallback: 'tudo',
  tieOrder: ['hoje', '7', '30', 'tudo'],
  limits: (today = todayInSaoPaulo()) => ({ min: addDays(today, -AUDIT_DAYS_BACK), max: today }),
  outOfRange: `Escolha uma data dos últimos ${AUDIT_DAYS_BACK} dias até hoje.`,
  maxDays: AUDIT_DAYS_BACK + 1,
};

const NO_ERRORS = {};

function dayLabel(day: string): string {
  const today = todayInSaoPaulo();
  if (day === today) return 'Hoje';
  if (day === addDays(today, -1)) return 'Ontem';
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
  arrivals,
  onOpen,
}: {
  day: string;
  entries: AuditLog[];
  arrivals: ReadonlyMap<string, number>;
  onOpen: (entry: AuditLog) => void;
}) {
  const headingId = useId();
  return (
    <div className="border-border border-t first:border-t-0">
      <h2 id={headingId} className={cx(groupHeader, 'text-text-muted text-xs font-semibold')}>
        {dayLabel(day)}
      </h2>
      <ul aria-labelledby={headingId} className="divide-border divide-y">
        {entries.map((entry) => {
          const arrival = arrivals.get(entry.id);
          return (
            <li key={entry.id} className={arrival === undefined ? undefined : stagger(arrival, 'row')}>
              <AuditRow entry={entry} onOpen={onOpen} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const ACTION_OPTIONS: readonly DropdownOption[] = [
  { value: '', label: 'Todas as ações' },
  ...AUDIT_AREAS.flatMap((area) =>
    actionsOf(area).map((value) => ({ value, label: ACTION_LABELS[value], group: area.label })),
  ),
];

const ENTITY_OPTIONS: readonly DropdownOption[] = [
  { value: '', label: 'Todos os itens' },
  ...Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label })),
];

function AuditFiltersCard() {
  const [action, setAction] = useSearchParam('acao');
  const [entity, setEntity] = useSearchParam('item');
  return (
    <Card className="flex flex-col gap-3 p-3 sm:flex-row lg:p-4">
      <Dropdown
        label="Ação"
        placeholder="Todas as ações"
        options={ACTION_OPTIONS}
        value={isAuditAction(action) ? action : ''}
        onChange={(value) => setAction(value, { replace: true })}
        className="sm:flex-1"
      />
      <Dropdown
        label="Tipo de item"
        placeholder="Todos os itens"
        options={ENTITY_OPTIONS}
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
  const filters = useAuditFilters();
  const listRef = useRef<HTMLElement>(null);
  const [openId, setOpenId] = useState<string>();
  const query = useInfiniteQuery({
    queryKey: queryKeys.adminAudit(filters),
    queryFn: ({ pageParam, signal }) => fetchAuditLogs(filters, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
  const pages = query.data?.pages ?? [];
  const entries = pages.flatMap((page) => page.items);
  const arrivals = new Map(
    pages.slice(1).flatMap((page) => page.items.map((entry, index) => [entry.id, index] as const)),
  );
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
      <PageHeader title="Auditoria" subtitle="O que foi feito no sistema, por quem e quando." />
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
                  title={filtered ? 'Nenhum registro com esses filtros' : 'Nenhum registro no período'}
                  description={
                    filtered
                      ? 'Tente outro período, ação ou tipo de item.'
                      : 'As ações de administradores, integrações e rotinas aparecem aqui.'
                  }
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
                  aria-label="Registros de auditoria"
                  className="overflow-hidden focus:outline-none"
                >
                  {groupConsecutive(entries, dayOf).map((group) => (
                    <AuditDay
                      key={group.key}
                      day={group.key}
                      entries={group.items}
                      arrivals={arrivals}
                      onOpen={(entry) => setOpenId(entry.id)}
                    />
                  ))}
                </Card>
                <p aria-live="polite" className="sr-only">
                  {plural(entries.length, 'registro carregado', 'registros carregados')}
                </p>
                <Reveal
                  value={query.isFetchNextPageError && errorMessage(error)}
                  className="[--reveal-gap:--spacing(4)]"
                >
                  {(message) => <FormAlert>{message}</FormAlert>}
                </Reveal>
                <Reveal value={query.hasNextPage || null} className="[--reveal-gap:--spacing(4)]">
                  {() => (
                    <div className="flex justify-center">
                      <Button
                        variant="secondary"
                        loading={query.isFetchingNextPage}
                        loadingLabel="Carregando"
                        onClick={() => void query.fetchNextPage()}
                      >
                        Carregar mais
                      </Button>
                    </div>
                  )}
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
