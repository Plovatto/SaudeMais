import type { ChartRow, ChartSeries } from '@components/ui';
import { formatDate } from '@lib/date';
import { seriesCopy } from './report-copy';
import { outcomesOf } from './report-outcomes';
import type { AdminReport } from './reports-api';

export type OutcomeGroup = 'completed' | 'open' | 'cancelled' | 'noShow';

const SERIES: Record<OutcomeGroup, ChartSeries<OutcomeGroup>> = {
  completed: { key: 'completed', label: 'Realizados', swatch: 'bg-chart-1' },
  open: { key: 'open', label: 'Em aberto', swatch: 'bg-chart-3' },
  cancelled: { key: 'cancelled', label: 'Cancelados', swatch: 'bg-chart-2' },
  noShow: { key: 'noShow', label: 'Faltas', swatch: 'bg-chart-4' },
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
