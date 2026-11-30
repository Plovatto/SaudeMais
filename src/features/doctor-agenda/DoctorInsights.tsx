import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarCheck, LuCalendarX, LuCheck, LuTimer, LuUserPlus, LuUserX } from 'react-icons/lu';
import { countDelta, present, rateDelta } from '@components/reports/report-deltas';
import { Card, QueryError, Segmented, StatTile, stagger, Swap, type StatDelta } from '@components/ui';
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

type Day = Insights['series'][number];

interface Tile {
  key: string;
  label: string;
  icon: ReactNode;
  value: number | string | undefined;
  format?: (value: number) => string;
  delta?: StatDelta | undefined;
  foot?: string | undefined;
  trend: readonly number[];
}

const ratio = (part: number, whole: number) => (whole === 0 ? null : part / whole);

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
  const series: readonly Day[] = data?.series ?? [];
  return [
    {
      key: 'completed',
      label: t('tiles.completed'),
      icon: <LuCheck />,
      value: current?.completed,
      delta: current && countDelta(current.completed, previous?.completed),
      foot:
        current && current.awaitingRecord > 0
          ? t('feet.awaitingRecord', {
              count: current.awaitingRecord,
              value: formatCount(current.awaitingRecord),
            })
          : undefined,
      trend: series.map((day) => day.completed),
    },
    {
      key: 'noShow',
      label: t('tiles.noShow'),
      icon: <LuUserX />,
      value: orDash(current?.noShowRate),
      format: formatPercent,
      delta: current && rateDelta(current.noShowRate, previous?.noShowRate, LOWER_IS_BETTER),
      foot: current && t('feet.noShow', { count: current.noShow, value: formatCount(current.noShow) }),
      trend: present(series.map((day) => ratio(day.noShow, day.completed + day.noShow))),
    },
    {
      key: 'cancellation',
      label: t('tiles.cancellation'),
      icon: <LuCalendarX />,
      value: orDash(current?.cancellationRate),
      format: formatPercent,
      delta: current && rateDelta(current.cancellationRate, previous?.cancellationRate, LOWER_IS_BETTER),
      foot:
        current &&
        t('feet.cancelledBy', {
          patient: formatPercent(current.patientCancellationRate ?? 0),
          doctor: formatPercent(current.doctorCancellationRate ?? 0),
        }),
      trend: present(series.map((day) => ratio(day.cancelled, day.total))),
    },
    {
      key: 'confirm',
      label: t('tiles.confirm'),
      icon: <LuTimer />,
      value: orDash(current?.medianConfirmHours),
      format: formatLeadTime,
      delta:
        current?.medianConfirmHours != null
          ? countDelta(current.medianConfirmHours, previous?.medianConfirmHours, LOWER_IS_BETTER)
          : undefined,
      foot: current && t('feet.confirm'),
      trend: present(series.map((day) => day.medianConfirmHours)),
    },
    {
      key: 'occupancy',
      label: t('tiles.occupancy'),
      icon: <LuCalendarCheck />,
      value: orDash(current?.occupancyRate),
      format: formatPercent,
      delta: current && rateDelta(current.occupancyRate, previous?.occupancyRate),
      foot:
        current &&
        t('feet.occupancy', { booked: formatCount(current.booked), offered: formatCount(current.offered) }),
      trend: present(series.map((day) => (day.offered === 0 ? null : Math.min(1, day.booked / day.offered)))),
    },
    {
      key: 'newPatients',
      label: t('tiles.newPatients'),
      icon: <LuUserPlus />,
      value: current?.newPatients,
      delta: current && countDelta(current.newPatients, previous?.newPatients),
      foot:
        current &&
        t('feet.returning', {
          count: current.returningPatients,
          value: formatCount(current.returningPatients),
        }),
      trend: series.map((day) => day.newPatients),
    },
  ];
}

export function DoctorInsights() {
  const { t } = useTranslation(['doctorInsights', 'reports']);
  const titleId = useId();
  const [param, setParam] = useSearchParam('indicadores', DEFAULT_INSIGHT_PERIOD);
  const period = isInsightPeriod(param) ? param : DEFAULT_INSIGHT_PERIOD;
  const query = useQuery(doctorInsightsQuery(period));
  const showError = query.isError && !query.data;

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 lg:gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={titleId} className="text-text text-lg font-bold tracking-[-0.01em]">
            {t('title')}
          </h2>
          <p className="text-text-secondary text-sm">{t(`versus.${period}`)}</p>
        </div>
        <Segmented
          label={t('period')}
          options={INSIGHT_PERIODS.map((value) => ({ value, label: periodLabel(t, value) }))}
          value={period}
          onValueChange={(value) => setParam(value, { replace: true })}
          className="max-sm:w-full"
        />
      </div>
      <Swap state={showError ? 'error' : 'tiles'}>
        {showError ? (
          <Card>
            <QueryError error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : (
          <div
            aria-busy={query.isPending || query.isPlaceholderData}
            className={cx(
              'grid grid-cols-2 gap-3 transition-opacity duration-(--duration-base) lg:grid-cols-3 lg:gap-4',
              query.isPlaceholderData && 'opacity-60',
            )}
          >
            {tilesOf(t, query.data).map(({ key, ...tile }, index) => (
              <StatTile key={key} {...tile} className={stagger(index)} />
            ))}
          </div>
        )}
      </Swap>
    </section>
  );
}
