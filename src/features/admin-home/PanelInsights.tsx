import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { LuCalendarCheck, LuStar } from 'react-icons/lu';
import { fetchAdminInsights, type AdminInsights, type Period } from '@components/reports/reports-api';
import { PANEL_GRID, panelSpan } from '@components/reports/panel-grid';
import {
  Card,
  Heatmap,
  MeterList,
  QueryError,
  Reveal,
  SectionCard,
  Skeleton,
  StatTile,
  stagger,
  Swap,
  type HeatmapAxis,
} from '@components/ui';
import { cx } from '@lib/cx';
import { weekdayName } from '@lib/date';
import { formatCount, formatLeadTime, formatPercent, formatScore } from '@lib/number';
import { queryKeys } from '@lib/query-keys';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

const SHORT_WEEKDAY_LENGTH = 3;

const weekdayAxis = (weekday: number): HeatmapAxis => {
  const label = weekdayName(weekday, { bare: true });
  return { key: String(weekday), label, short: label.slice(0, SHORT_WEEKDAY_LENGTH) };
};

const WORKDAYS = 5;

const LEAD_TIMES = [
  'sameDay',
  'upTo3Days',
  'upTo7Days',
  'upTo14Days',
  'upTo30Days',
  'over30Days',
] as const satisfies readonly (keyof Omit<AdminInsights['leadTime'], 'medianHours'>)[];

const describeBookings = (t: TFunction<'adminHome'>) => (value: number) =>
  value === 0 ? t('demand.none') : t('demand.bookings', { count: value, value: formatCount(value) });

function demandGrid(heatmap: AdminInsights['heatmap'], t: TFunction<'adminHome'>) {
  const hours = heatmap.map(({ hour }) => hour);
  const first = Math.min(...hours);
  const last = Math.max(...hours);
  const rows = WEEKDAYS.filter(
    (weekday) => weekday <= WORKDAYS || heatmap.some((cell) => cell.weekday === weekday),
  ).map(weekdayAxis);
  const columns = Array.from({ length: last - first + 1 }, (_, index) => {
    const hour = first + index;
    return {
      key: String(hour),
      label: t('demand.hourRange', { from: hour, to: hour + 1 }),
      short: t('demand.hourShort', { hour }),
    };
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

function DemandCard({ heatmap, className }: { heatmap: AdminInsights['heatmap']; className: string }) {
  const { t } = useTranslation(['adminHome', 'reports']);
  return (
    <SectionCard title={t('demand.title')} description={t('demand.description')} className={className}>
      {heatmap.length === 0 ? (
        <p className="text-text-secondary text-sm">{t('demand.empty')}</p>
      ) : (
        <Heatmap
          label={t('demand.label')}
          rowHeader={t('reports:series.rowHeaderDay')}
          peakLabel={t('demand.peak')}
          describe={describeBookings(t)}
          {...demandGrid(heatmap, t)}
        />
      )}
    </SectionCard>
  );
}

function LeadTimeCard({ leadTime, className }: { leadTime: AdminInsights['leadTime']; className: string }) {
  const { t } = useTranslation('adminHome');
  const items = LEAD_TIMES.map((key) => ({
    key,
    label: t(`leadTime.buckets.${key}`),
    value: leadTime[key],
  }));
  return (
    <SectionCard title={t('leadTime.title')} description={t('leadTime.description')} className={className}>
      <Reveal value={leadTime.medianHours} className="[--reveal-gap:--spacing(4)]">
        {(median) => (
          <div className="flex flex-col gap-1">
            <span className="text-text text-[1.875rem]/[1.1] font-[650] tracking-[-0.02em] tabular-nums">
              {formatLeadTime(median)}
            </span>
            <p className="text-text-secondary text-[0.8125rem]">{t('leadTime.median')}</p>
          </div>
        )}
      </Reveal>
      <MeterList
        label={t('leadTime.label')}
        max={Math.max(0, ...items.map(({ value }) => value))}
        items={items}
      />
    </SectionCard>
  );
}

function ExperienceTiles({ insights }: { insights: AdminInsights }) {
  const { t } = useTranslation('adminHome');
  const { satisfaction, occupancy } = insights;
  const averages = satisfaction.series.flatMap(({ average }) => (average === null ? [] : [average]));
  return (
    <div className={cx('grid grid-cols-2 gap-3 lg:gap-4', panelSpan.full, stagger(6))}>
      <StatTile
        label={t('experience.satisfaction')}
        icon={<LuStar />}
        value={satisfaction.average ?? '—'}
        format={formatScore}
        trend={averages.length > 1 ? averages : undefined}
        foot={
          satisfaction.ratings === 0
            ? t('experience.noRatings')
            : t('experience.satisfactionFoot', {
                count: satisfaction.ratings,
                value: formatCount(satisfaction.ratings),
              })
        }
      />
      <StatTile
        label={t('experience.occupancy')}
        icon={<LuCalendarCheck />}
        value={occupancy.occupancy ?? '—'}
        format={formatPercent}
        meter={occupancy.occupancy ?? undefined}
        foot={
          occupancy.offered === 0
            ? t('experience.noSlots')
            : t('experience.occupancyFoot', {
                booked: formatCount(occupancy.booked),
                offered: formatCount(occupancy.offered),
              })
        }
      />
    </div>
  );
}

export function PanelInsights({ period }: { period: Period }) {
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
        <div aria-busy={query.isPending} className={PANEL_GRID}>
          {query.data ? (
            <>
              <DemandCard heatmap={query.data.heatmap} className={cx(panelSpan.wide, stagger(5))} />
              <LeadTimeCard leadTime={query.data.leadTime} className={cx(panelSpan.side, stagger(5))} />
              <ExperienceTiles insights={query.data} />
            </>
          ) : (
            <>
              <Skeleton className={cx('h-80', panelSpan.wide)} />
              <Skeleton className={cx('h-80', panelSpan.side)} />
              <Skeleton className={cx('h-32', panelSpan.full)} />
            </>
          )}
        </div>
      )}
    </Swap>
  );
}
