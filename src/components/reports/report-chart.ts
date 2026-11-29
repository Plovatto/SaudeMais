import type { ChartRow, ChartSeries } from '@components/ui';
import { formatDate } from '@lib/date';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import { seriesCopy } from './report-copy';
import { outcomesOf } from './report-outcomes';
import type { AdminReport } from './reports-api';

export type OutcomeGroup = 'completed' | 'open' | 'cancelled' | 'noShow';

const SWATCHES = {
  completed: 'bg-chart-1',
  open: 'bg-chart-3',
  cancelled: 'bg-chart-2',
  noShow: 'bg-chart-4',
} as const satisfies Record<OutcomeGroup, string>;

export const outcomeLabel = (group: OutcomeGroup) => i18n.t(`reports:outcomes.${group}`);

const seriesOf = (group: OutcomeGroup): ChartSeries<OutcomeGroup> =>
  liveLabels({ key: group, swatch: SWATCHES[group] }, ['label'], () => outcomeLabel(group));

const SERIES: Record<OutcomeGroup, ChartSeries<OutcomeGroup>> = {
  completed: seriesOf('completed'),
  open: seriesOf('open'),
  cancelled: seriesOf('cancelled'),
  noShow: seriesOf('noShow'),
};

export const outcomeSeries = (groups: readonly OutcomeGroup[]) => groups.map((group) => SERIES[group]);

export function outcomeRows({ series, period }: AdminReport): ChartRow<OutcomeGroup>[] {
  const { rowLabel } = seriesCopy(period.granularity);
  return series.map((point) => {
    const { completed, open, cancelled, noShow } = outcomesOf(point);
    return {
      key: point.start,
      label: rowLabel(point.start),
      axisLabel: formatDate(point.start, { year: false }),
      values: { completed, open, cancelled, noShow },
    };
  });
}
