import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { LuCalendarDays, LuCheck, LuUsers, LuX } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import { countDelta, rateDelta } from '@components/reports/report-deltas';
import {
  attendanceRate,
  cancellationRate,
  outcomesOf,
  reportOutcomes,
  type Outcomes,
} from '@components/reports/report-outcomes';
import {
  comparison,
  DEFAULT_PRESET,
  PERIOD_PRESETS,
  PANEL_PRESETS,
  panelPeriod,
  type PanelPreset,
} from '@components/reports/report-periods';
import { NoBookings } from '@components/reports/NoBookings';
import { seriesCopy, TOP_LISTS } from '@components/reports/report-copy';
import { outcomeRows, outcomeSeries } from '@components/reports/report-chart';
import { fetchAdminReport, type AdminReport } from '@components/reports/reports-api';
import { PANEL, PANEL_GRID, panelSpan } from '@components/reports/panel-grid';
import {
  Card,
  MeterList,
  QueryError,
  SectionCard,
  Segmented,
  Skeleton,
  StackedColumns,
  StatTile,
  stagger,
  Swap,
  AnimatedNumber,
  DeltaBadge,
} from '@components/ui';
import { useSearchParam } from '@hooks/useSearchParam';
import { cx } from '@lib/cx';
import { formatDate } from '@lib/date';
import { formatAverage, formatCount, formatPercent } from '@lib/number';
import { pluralWord } from '@lib/plural';
import { queryKeys } from '@lib/query-keys';
import { fetchAdminHome } from './admin-home-api';
import { PanelInsights } from './PanelInsights';
import { StatusDonut } from './StatusDonut';

const isPanelPreset = (value: string): value is PanelPreset =>
  PANEL_PRESETS.some((preset) => preset === value);

const PERIOD_OPTIONS = PERIOD_PRESETS.filter(({ value }) => isPanelPreset(value));

const SERIES = outcomeSeries(['completed', 'cancelled', 'noShow']);

const present = (values: readonly (number | null)[]) =>
  values.filter((value): value is number => value !== null);

function TodayTile() {
  const { data, isError } = useQuery({
    queryKey: queryKeys.adminHome,
    queryFn: ({ signal }) => fetchAdminHome(signal),
  });
  return (
    <StatTile
      label="Consultas hoje"
      icon={<LuCalendarDays />}
      value={isError ? '—' : data?.appointmentsToday}
      foot={
        isError
          ? 'Não foi possível carregar.'
          : data &&
            `${formatCount(data.patients)} ${pluralWord(data.patients, 'paciente', 'pacientes')} e ${formatCount(data.doctors)} ${pluralWord(data.doctors, 'médico', 'médicos')} ativos`
      }
      className={stagger(3)}
    />
  );
}

interface StatsProps {
  outcomes: Outcomes | undefined;
  previous: Outcomes | undefined;
  report: AdminReport | undefined;
  versus: string;
}

function PanelStats({ outcomes, previous, report, versus }: StatsProps) {
  const points = report?.series.map(outcomesOf) ?? [];
  const done = outcomes && countDelta(outcomes.completed, previous?.completed);
  const attendance = outcomes && previous && rateDelta(attendanceRate(outcomes), attendanceRate(previous));
  const cancelled =
    outcomes &&
    previous &&
    rateDelta(cancellationRate(outcomes), cancellationRate(previous), { higherIsBetter: false });
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatTile
        label="Realizados"
        icon={<LuCheck />}
        value={outcomes?.completed}
        delta={done}
        foot={done && versus}
        trend={points.map((point) => point.completed)}
        className={stagger(0)}
      />
      <StatTile
        label="Comparecimento"
        icon={<LuUsers />}
        value={outcomes && (attendanceRate(outcomes) ?? '—')}
        format={formatPercent}
        delta={attendance}
        foot={attendance && versus}
        trend={present(points.map(attendanceRate))}
        className={stagger(1)}
      />
      <StatTile
        label="Cancelamentos"
        icon={<LuX />}
        value={outcomes && (cancellationRate(outcomes) ?? '—')}
        format={formatPercent}
        delta={cancelled}
        foot={cancelled && versus}
        trend={present(points.map(cancellationRate))}
        className={stagger(2)}
      />
      <TodayTile />
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div aria-busy="true" className={PANEL_GRID}>
      <Skeleton className={cx('h-80', panelSpan.wide)} />
      <Skeleton className={cx('h-80', panelSpan.side)} />
      <Skeleton className={cx('h-56', panelSpan.half)} />
      <Skeleton className={cx('h-56', panelSpan.half)} />
    </div>
  );
}

function PanelCharts({
  report,
  outcomes,
  previous,
}: {
  report: AdminReport;
  outcomes: Outcomes;
  previous?: Outcomes | undefined;
}) {
  const copy = seriesCopy(report.period.granularity);
  const delta = countDelta(outcomes.total, previous?.total);
  const average = outcomes.total / Math.max(report.series.length, 1);
  return (
    <div className={PANEL_GRID}>
      <SectionCard
        title="Volume de agendamentos"
        description="Consultas e exames marcados no período, pela situação atual."
        className={cx(panelSpan.wide, stagger(1))}
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <span className="text-text text-[1.875rem]/[1.1] font-[650] tracking-[-0.02em] tabular-nums">
              <AnimatedNumber value={outcomes.total} />
            </span>
            {delta && <DeltaBadge delta={delta} />}
          </div>
          <p className="text-text-secondary text-[0.8125rem]">
            média de <b className="text-text tabular-nums">{formatAverage(average)}</b> por {copy.unit}
          </p>
        </div>
        <StackedColumns
          label={copy.title}
          rowHeader={copy.rowHeader}
          series={SERIES}
          rows={outcomeRows(report)}
        />
      </SectionCard>
      <SectionCard
        title="Situação dos agendamentos"
        description="Cancelados inclui os pedidos não confirmados a tempo."
        className={cx(panelSpan.side, stagger(2))}
      >
        <StatusDonut
          total={outcomes.total}
          center="realizados"
          parts={[
            {
              key: 'completed',
              label: 'Realizados',
              value: outcomes.completed,
              swatch: 'bg-chart-1',
              stroke: 'var(--chart-1)',
            },
            {
              key: 'cancelled',
              label: 'Cancelados',
              value: outcomes.cancelled,
              swatch: 'bg-chart-2',
              stroke: 'var(--chart-2)',
            },
            {
              key: 'noShow',
              label: 'Faltas',
              value: outcomes.noShow,
              swatch: 'bg-chart-4',
              stroke: 'var(--chart-4)',
            },
            {
              key: 'open',
              label: 'Em aberto',
              value: outcomes.open,
              swatch: 'border-border-field bg-surface-strong border',
            },
          ]}
        />
      </SectionCard>
      {TOP_LISTS.map(({ key, title, empty }, index) => {
        const items = report[key];
        return (
          <SectionCard key={key} title={title} className={cx(panelSpan.half, stagger(3 + index))}>
            {items.length === 0 ? (
              <p className="text-text-secondary text-sm">{empty}</p>
            ) : (
              <MeterList
                label={title}
                max={items[0]?.total ?? 0}
                items={items.map(({ id, name, total }) => ({ key: id, label: name, value: total }))}
              />
            )}
          </SectionCard>
        );
      })}
    </div>
  );
}

export function AdminHomePage() {
  const [presetParam, setPreset] = useSearchParam('periodo', DEFAULT_PRESET);
  const preset = isPanelPreset(presetParam) ? presetParam : DEFAULT_PRESET;
  const period = panelPeriod(preset);
  const { period: before, label: versus } = comparison(preset, period);
  const current = useQuery({
    queryKey: queryKeys.adminReport(period),
    queryFn: ({ signal }) => fetchAdminReport(period, signal),
    placeholderData: keepPreviousData,
  });
  const past = useQuery({
    queryKey: queryKeys.adminReport(before),
    queryFn: ({ signal }) => fetchAdminReport(before, signal),
    placeholderData: keepPreviousData,
  });
  const report = current.data;
  const outcomes = report && reportOutcomes(report);
  const previous = past.data && reportOutcomes(past.data);

  return (
    <>
      <PageHeader
        title="Painel"
        subtitle={`Visão geral da clínica · ${formatDate(period.from)} a ${formatDate(period.to)}`}
        action={
          <div className="flex">
            <Segmented
              label="Período"
              options={PERIOD_OPTIONS}
              value={preset}
              onValueChange={(value) => setPreset(value, { replace: true })}
              className="flex-1"
            />
          </div>
        }
      />
      <Swap state={current.isError ? 'error' : 'ready'}>
        {current.isError ? (
          <Card>
            <QueryError error={current.error} onRetry={() => void current.refetch()} />
          </Card>
        ) : (
          <div
            aria-busy={current.isPlaceholderData}
            className={cx(
              PANEL,
              'flex flex-col gap-4 transition-opacity duration-(--duration-base) lg:gap-5',
              current.isPlaceholderData && 'opacity-60',
            )}
          >
            <PanelStats outcomes={outcomes} previous={previous} report={report} versus={versus} />
            <Swap state={!report || !outcomes ? 'loading' : outcomes.total === 0 ? 'empty' : 'ready'}>
              {!report || !outcomes ? (
                <PanelSkeleton />
              ) : outcomes.total === 0 ? (
                <NoBookings />
              ) : (
                <>
                  <PanelCharts report={report} outcomes={outcomes} previous={previous} />
                  <PanelInsights period={period} />
                </>
              )}
            </Swap>
          </div>
        )}
      </Swap>
    </>
  );
}
