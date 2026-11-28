import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchAdminInsights, type AdminInsights, type Period } from '@components/reports/reports-api';
import {
  Card,
  Heatmap,
  MeterList,
  QueryError,
  Reveal,
  SectionCard,
  Skeleton,
  stagger,
  Swap,
  type HeatmapAxis,
} from '@components/ui';
import { cx } from '@lib/cx';
import { formatCount, formatDays, formatHours } from '@lib/number';
import { pluralWord } from '@lib/plural';
import { queryKeys } from '@lib/query-keys';

const WEEKDAYS: readonly HeatmapAxis[] = [
  { key: '1', label: 'Segunda', short: 'Seg' },
  { key: '2', label: 'Terça', short: 'Ter' },
  { key: '3', label: 'Quarta', short: 'Qua' },
  { key: '4', label: 'Quinta', short: 'Qui' },
  { key: '5', label: 'Sexta', short: 'Sex' },
  { key: '6', label: 'Sábado', short: 'Sáb' },
  { key: '7', label: 'Domingo', short: 'Dom' },
];

const WORKDAYS = 5;

const LEAD_TIMES: readonly { key: keyof Omit<AdminInsights['leadTime'], 'medianHours'>; label: string }[] = [
  { key: 'sameDay', label: 'Menos de 24 horas' },
  { key: 'upTo3Days', label: '1 a 3 dias' },
  { key: 'upTo7Days', label: '3 a 7 dias' },
  { key: 'upTo14Days', label: '7 a 14 dias' },
  { key: 'upTo30Days', label: '14 a 30 dias' },
  { key: 'over30Days', label: '30 dias ou mais' },
];

const HEATMAP_LABEL = 'Agendamentos por dia da semana e hora de início';

const describeBookings = (value: number) =>
  value === 0
    ? 'Nenhum agendamento'
    : `${formatCount(value)} ${pluralWord(value, 'agendamento', 'agendamentos')}`;

function demandGrid(heatmap: AdminInsights['heatmap']) {
  const hours = heatmap.map(({ hour }) => hour);
  const first = Math.min(...hours);
  const last = Math.max(...hours);
  const rows = WEEKDAYS.filter(
    (_, index) => index < WORKDAYS || heatmap.some(({ weekday }) => weekday === index + 1),
  );
  const columns = Array.from({ length: last - first + 1 }, (_, index) => {
    const hour = first + index;
    return { key: String(hour), label: `${hour}h às ${hour + 1}h`, short: `${hour}h` };
  });
  const values = rows.map(({ key }) =>
    columns.map(
      (column) =>
        heatmap.find(({ weekday, hour }) => String(weekday) === key && String(hour) === column.key)?.total ??
        0,
    ),
  );
  return { rows, columns, values };
}

const formatLead = (hours: number) => (hours < 48 ? formatHours(hours * 60) : formatDays(hours));

function DemandCard({ heatmap, className }: { heatmap: AdminInsights['heatmap']; className: string }) {
  return (
    <SectionCard
      title="Horários de maior procura"
      description="Consultas e exames ativos do período, pelo dia e pela hora de início."
      className={className}
    >
      {heatmap.length === 0 ? (
        <p className="text-text-secondary text-sm">Nenhum agendamento ativo no período.</p>
      ) : (
        <Heatmap
          label={HEATMAP_LABEL}
          rowHeader="Dia"
          peakLabel="Maior procura"
          describe={describeBookings}
          {...demandGrid(heatmap)}
        />
      )}
    </SectionCard>
  );
}

function LeadTimeCard({ leadTime, className }: { leadTime: AdminInsights['leadTime']; className: string }) {
  const items = LEAD_TIMES.map(({ key, label }) => ({ key, label, value: leadTime[key] }));
  return (
    <SectionCard
      title="Antecedência dos agendamentos"
      description="Tempo entre o pedido e o horário marcado."
      className={className}
    >
      <Reveal value={leadTime.medianHours} className="[--reveal-gap:--spacing(4)]">
        {(median) => (
          <div className="flex flex-col gap-1">
            <span className="text-text text-[1.875rem]/[1.1] font-[650] tracking-[-0.02em] tabular-nums">
              {formatLead(median)}
            </span>
            <p className="text-text-secondary text-[0.8125rem]">de antecedência na mediana</p>
          </div>
        )}
      </Reveal>
      <MeterList
        label="Agendamentos por antecedência"
        max={Math.max(0, ...items.map(({ value }) => value))}
        items={items}
      />
    </SectionCard>
  );
}

export function PanelInsights({ period, grid }: { period: Period; grid: string }) {
  const query = useQuery({
    queryKey: queryKeys.adminInsights(period),
    queryFn: ({ signal }) => fetchAdminInsights(period, signal),
    placeholderData: keepPreviousData,
  });
  const state = query.isError ? 'error' : query.data ? 'ready' : 'loading';
  return (
    <Swap state={state}>
      {query.isError ? (
        <Card>
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        </Card>
      ) : (
        <div aria-busy={query.isPending} className={grid}>
          {query.data ? (
            <>
              <DemandCard
                heatmap={query.data.heatmap}
                className={cx('min-[1281px]:col-span-8', stagger(5))}
              />
              <LeadTimeCard
                leadTime={query.data.leadTime}
                className={cx('min-[1281px]:col-span-4', stagger(5))}
              />
            </>
          ) : (
            <>
              <Skeleton className="h-80 min-[1281px]:col-span-8" />
              <Skeleton className="h-80 min-[1281px]:col-span-4" />
            </>
          )}
        </div>
      )}
    </Swap>
  );
}
