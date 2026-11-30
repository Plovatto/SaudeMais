import type { StatDelta } from '@components/ui';
import { formatDate } from '@lib/date';
import { i18n } from '@lib/i18n';
import { formatCount, formatDays, formatHours, formatPercent, formatPoints, formatScore } from '@lib/number';
import type {
  AssistantFormat,
  AssistantMetricCard,
  AssistantPeriod,
  AssistantTableCard,
} from '../assistant-types';

const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const PERCENT_SCALE = 100;

const FORMATTERS: Record<AssistantFormat, (value: number) => string> = {
  count: formatCount,
  percent: (value) => formatPercent(value / PERCENT_SCALE),
  rating: formatScore,
  hours: (value) => formatHours(value * MINUTES_PER_HOUR),
  days: (value) => formatDays(value * HOURS_PER_DAY),
};

export const formatterOf = (format: AssistantFormat = 'count') => FORMATTERS[format];

export const formatValue = (value: number, format?: AssistantFormat) => formatterOf(format)(value);

export const formatCell = (value: string | number | null, format?: AssistantFormat) =>
  value === null ? '—' : typeof value === 'number' ? formatValue(value, format) : value;

export const formatPeriod = ({ from, to }: AssistantPeriod) =>
  i18n.t('assistant:cards.period', { from: formatDate(from), to: formatDate(to) });

const sign = (value: number) => (value > 0 ? '+' : value < 0 ? '−' : '');

const DELTA_COLUMN = /^change/;

const RELATIVE_CHANGE_COLUMN = 'changePercent';

export function formatColumnCell(
  value: string | number | null,
  { key, format }: Pick<AssistantTableCard['columns'][number], 'key' | 'format'>,
): string {
  if (!DELTA_COLUMN.test(key) || typeof value !== 'number') return formatCell(value, format);
  const size =
    format === 'percent' && key !== RELATIVE_CHANGE_COLUMN
      ? formatPoints(Math.abs(value))
      : formatValue(Math.abs(value), format);
  return `${sign(value)}${size}`;
}

export function metricDelta({ delta, format, better }: AssistantMetricCard): StatDelta | undefined {
  if (!delta) return undefined;
  const { absolute, percent } = delta;
  const size =
    format === 'percent'
      ? formatPoints(Math.abs(absolute))
      : percent === null
        ? formatValue(Math.abs(absolute), format)
        : formatPercent(Math.abs(percent) / PERCENT_SCALE);
  return {
    text: `${sign(absolute)}${size}`,
    rising: absolute >= 0,
    good: absolute === 0 || absolute > 0 === (better === 'up'),
  };
}

export const SERIES_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-4)',
  'var(--chart-3)',
] as const;

export const seriesColor = (index: number) => SERIES_COLORS[index % SERIES_COLORS.length] ?? SERIES_COLORS[0];
