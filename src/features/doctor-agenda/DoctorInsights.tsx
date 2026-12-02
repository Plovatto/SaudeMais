import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { HomeColumns } from '@components/layout/HomeColumns';
import { countDelta, rateDelta } from '@components/reports/report-deltas';
import {
  AnimatedNumber,
  Card,
  DeltaBadge,
  MeterBar,
  QueryError,
  SectionCard,
  SectionLink,
  Segmented,
  Skeleton,
  StatTile,
  Swap,
  type StatDelta,
} from '@components/ui';
import { DOCTOR_INSIGHTS_PATH } from '@constants/doctor-agenda';
import { useSearchParam } from '@hooks/useSearchParam';
import { cx } from '@lib/cx';
import { formatCount, formatLeadTime, formatPercent } from '@lib/number';
import {
  DEFAULT_INSIGHT_PERIOD,
  doctorInsightsQuery,
  INSIGHT_PERIODS,
  isInsightPeriod,
  type DoctorInsights as Insights,
  type InsightPeriod,
} from './insights-api';

type Totals = Insights['current'];

interface Tile {
  key: string;
  label: string;
  value: number | string | undefined;
  format?: (value: number) => string;
  delta?: StatDelta | undefined;
  foot?: string | undefined;
  meter?: number | undefined;
}

const SUMMARY_KEYS = ['completed', 'noShow', 'occupancy', 'newPatients'];
const HEADLINE_KEYS = ['occupancy'];
const VOLUME_KEYS = ['completed', 'newPatients'];
const ATTENTION_KEYS = ['noShow', 'cancellation', 'confirm'];

type FigureProps = {
  value: Tile['value'];
  format?: Tile['format'] | undefined;
  className?: string;
};

const LOWER_IS_BETTER = { higherIsBetter: false };

const periodLabel = (t: TFunction<['doctorInsights', 'reports']>, period: InsightPeriod) =>
  period === '7'
    ? t('reports:period.presets.last7')
    : period === '30'
      ? t('reports:period.presets.last30')
      : t('last90');

const orDash = (value: number | null | undefined) => (value === undefined ? undefined : (value ?? '—'));

function tilesOf(t: TFunction<['doctorInsights', 'reports']>, data: Insights | undefined): Tile[] {
  const current: Totals | undefined = data?.current;
  const previous: Totals | undefined = data?.previous;
  return [
    {
      key: 'completed',
      label: t('tiles.completed'),
      value: current?.completed,
      delta: current && countDelta(current.completed, previous?.completed),
      foot:
        current && current.awaitingRecord > 0
          ? t('feet.awaitingRecord', {
              count: current.awaitingRecord,
              value: formatCount(current.awaitingRecord),
            })
          : undefined,
    },
    {
      key: 'noShow',
      label: t('tiles.noShow'),
      value: orDash(current?.noShowRate),
      format: formatPercent,
      delta: current && rateDelta(current.noShowRate, previous?.noShowRate, LOWER_IS_BETTER),
      foot: current && t('feet.noShow', { count: current.noShow, value: formatCount(current.noShow) }),
    },
    {
      key: 'cancellation',
      label: t('tiles.cancellation'),
      value: orDash(current?.cancellationRate),
      format: formatPercent,
      delta: current && rateDelta(current.cancellationRate, previous?.cancellationRate, LOWER_IS_BETTER),
      foot:
        current &&
        t('feet.cancelledBy', {
          patient: formatPercent(current.patientCancellationRate ?? 0),
          doctor: formatPercent(current.doctorCancellationRate ?? 0),
        }),
    },
    {
      key: 'confirm',
      label: t('tiles.confirm'),
      value: orDash(current?.medianConfirmHours),
      format: formatLeadTime,
      delta:
        current?.medianConfirmHours != null
          ? countDelta(current.medianConfirmHours, previous?.medianConfirmHours, LOWER_IS_BETTER)
          : undefined,
      foot: current && t('feet.confirm'),
    },
    {
      key: 'occupancy',
      label: t('tiles.occupancy'),
      value: orDash(current?.occupancyRate),
      format: formatPercent,
      delta: current && rateDelta(current.occupancyRate, previous?.occupancyRate),
      meter: current ? (current.occupancyRate ?? 0) : undefined,
      foot:
        current &&
        t('feet.occupancy', { booked: formatCount(current.booked), offered: formatCount(current.offered) }),
    },
    {
      key: 'newPatients',
      label: t('tiles.newPatients'),
      value: current?.newPatients,
      delta: current && countDelta(current.newPatients, previous?.newPatients),
      foot:
        current &&
        t('feet.returning', {
          count: current.returningPatients,
          value: formatCount(current.returningPatients),
        }),
    },
  ];
}

function InsightFigure({ value, format = formatCount, className }: FigureProps) {
  if (value === undefined) return <Skeleton className="h-7 w-14" />;
  return (
    <p
      className={cx('text-text text-[1.375rem]/[1.15] font-[650] tracking-[-0.02em] tabular-nums', className)}
    >
      {typeof value === 'number' ? <AnimatedNumber value={value} format={format} /> : value}
    </p>
  );
}

function InsightRow({ label, value, format, delta, foot }: Omit<Tile, 'key'>) {
  return (
    <section
      aria-label={label}
      aria-busy={value === undefined}
      className="flex items-center gap-3.5 px-4 py-3.5 lg:px-5"
    >
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <p className="text-text text-sm font-semibold">{label}</p>
        {foot && <p className="text-text-muted text-xs">{foot}</p>}
        {delta && <DeltaBadge delta={delta} />}
      </div>
      <InsightFigure value={value} format={format} className="min-w-16 shrink-0 text-end" />
    </section>
  );
}

export function InsightsSummary() {
  const { t } = useTranslation(['doctorInsights', 'common']);
  const query = useQuery(doctorInsightsQuery(DEFAULT_INSIGHT_PERIOD));
  const figures = tilesOf(t, query.data).filter(({ key }) => SUMMARY_KEYS.includes(key));

  return (
    <SectionCard
      title={t('title')}
      description={t(`versus.${DEFAULT_INSIGHT_PERIOD}`)}
      action={<SectionLink to={DOCTOR_INSIGHTS_PATH}>{t('common:actions.seeAll')}</SectionLink>}
      flush
    >
      {query.isError && !query.data ? (
        <QueryError padded error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <dl className="bg-border rounded-b-card grid grid-cols-2 gap-px overflow-hidden lg:grid-cols-4">
          {figures.map(({ key, label, value, format, delta, foot, meter }) => (
            <div key={key} className="bg-surface flex min-w-0 flex-col items-start gap-1.5 px-4 py-4 lg:px-5">
              <dt className="text-text-secondary text-[0.8125rem] font-semibold">{label}</dt>
              <dd className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <InsightFigure value={value} format={format} className="text-[1.75rem]" />
                {delta && <DeltaBadge delta={delta} />}
              </dd>
              {foot && <dd className="text-text-muted text-xs">{foot}</dd>}
              {meter !== undefined && (
                <dd className="mt-auto w-full pt-1">
                  <MeterBar share={meter} />
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
    </SectionCard>
  );
}

function InsightGroups({ tiles }: { tiles: readonly Tile[] }) {
  const { t } = useTranslation('doctorInsights');
  const pick = (keys: readonly string[]) => tiles.filter((tile) => keys.includes(tile.key));
  return (
    <HomeColumns
      stretch
      main={
        <>
          {pick(HEADLINE_KEYS).map(({ key, ...tile }) => (
            <StatTile key={key} {...tile} />
          ))}
          <div className="grid flex-1 grid-cols-2 gap-4 lg:gap-5">
            {pick(VOLUME_KEYS).map(({ key, ...tile }) => (
              <StatTile key={key} {...tile} />
            ))}
          </div>
        </>
      }
      side={
        <SectionCard title={t('attention')} flush>
          <div className="divide-border divide-y">
            {pick(ATTENTION_KEYS).map(({ key, ...tile }) => (
              <InsightRow key={key} {...tile} />
            ))}
          </div>
        </SectionCard>
      }
    />
  );
}

export function DoctorInsights() {
  const { t } = useTranslation(['doctorInsights', 'reports']);
  const [param, setParam] = useSearchParam('indicadores', DEFAULT_INSIGHT_PERIOD);
  const period = isInsightPeriod(param) ? param : DEFAULT_INSIGHT_PERIOD;
  const query = useQuery(doctorInsightsQuery(period));
  const showError = query.isError && !query.data;

  return (
    <section aria-label={t('title')} className="flex flex-col gap-3 lg:gap-4">
      <Segmented
        label={t('period')}
        options={INSIGHT_PERIODS.map((value) => ({ value, label: periodLabel(t, value) }))}
        value={period}
        onValueChange={(value) => setParam(value, { replace: true })}
        className="max-sm:w-full sm:self-start"
      />
      <p className="text-text-secondary text-sm">{t(`versus.${period}`)}</p>
      <Swap state={showError ? 'error' : 'rows'}>
        {showError ? (
          <Card>
            <QueryError error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : (
          <div
            aria-busy={query.isPending || query.isPlaceholderData}
            className={cx(
              'flex flex-col gap-3 transition-opacity duration-(--duration-base) lg:gap-4',
              query.isPlaceholderData && 'opacity-60',
            )}
          >
            <InsightGroups tiles={tilesOf(t, query.data)} />
          </div>
        )}
      </Swap>
    </section>
  );
}
