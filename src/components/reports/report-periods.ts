import { addDays, addYears, daysBetween, formatMonthName, todayInSaoPaulo, type DateLimits } from '@lib/date';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import type { Period } from './reports-api';

export const MAX_REPORT_DAYS = 366;
export const REPORT_YEARS_BACK = 5;

export function reportLimits(today = todayInSaoPaulo()): DateLimits {
  return { min: addYears(today, -REPORT_YEARS_BACK), max: addDays(today, 365) };
}

const monthStart = (date: string) => `${date.slice(0, 8)}01`;

const yearBefore = (date: string) => `${Number(date.slice(0, 4)) - 1}${date.slice(4)}`;

const untilYesterday = (period: (yesterday: string) => Period) => (today: string) =>
  period(addDays(today, -1));

const lastDays = (days: number) =>
  untilYesterday((yesterday) => ({ from: addDays(yesterday, 1 - days), to: yesterday }));

export interface PeriodPresetOption<T extends string = string> {
  value: T;
  label: string;
  period: (today: string) => Period;
}

export interface PeriodConfig<T extends string = string> {
  presets: readonly PeriodPresetOption<T>[];
  fallback: T;
  tieOrder: readonly T[];
  limits: (today?: string) => DateLimits;
  outOfRange: string;
  maxDays: number;
}

export const preset = <const Value extends string>(
  value: Value,
  label: () => string,
  period: (today: string) => Period,
) => liveLabels({ value, period }, ['label'], label);

export const PERIOD_PRESETS = [
  preset(
    'hoje',
    () => i18n.t('reports:period.presets.today'),
    (today) => ({ from: today, to: today }),
  ),
  preset('7', () => i18n.t('reports:period.presets.last7'), lastDays(7)),
  preset('30', () => i18n.t('reports:period.presets.last30'), lastDays(30)),
  preset(
    'mes',
    () => i18n.t('reports:period.presets.thisMonth'),
    (today) => {
      const from = monthStart(today);
      return { from, to: today === from ? today : addDays(today, -1) };
    },
  ),
  preset(
    'mes-passado',
    () => i18n.t('reports:period.presets.lastMonth'),
    (today) => {
      const end = addDays(monthStart(today), -1);
      return { from: monthStart(end), to: end };
    },
  ),
  preset(
    '365',
    () => i18n.t('reports:period.presets.last12Months'),
    (today) => {
      const start = monthStart(today);
      return { from: yearBefore(start), to: addDays(start, -1) };
    },
  ),
] as const satisfies readonly PeriodPresetOption[];

export type PeriodPreset = (typeof PERIOD_PRESETS)[number]['value'];

export const DEFAULT_PRESET = '30' satisfies PeriodPreset;

export const PANEL_PRESETS = ['7', '30', 'mes', '365'] as const satisfies readonly PeriodPreset[];

export type PanelPreset = (typeof PANEL_PRESETS)[number];

export const panelPeriod = (preset: PanelPreset, today = todayInSaoPaulo()): Period =>
  presetPeriod(preset, today);

export const REPORT_PERIODS: PeriodConfig<PeriodPreset> = liveLabels(
  {
    presets: PERIOD_PRESETS,
    fallback: DEFAULT_PRESET,
    tieOrder: ['mes', 'mes-passado', 'hoje', '7', '30', '365'],
    limits: reportLimits,
    maxDays: MAX_REPORT_DAYS,
  },
  ['outOfRange'],
  () => i18n.t('reports:period.outOfRange', { years: REPORT_YEARS_BACK }),
);

export const isPresetOf = <T extends string>(config: PeriodConfig<T>, value: string | null): value is T =>
  config.presets.some((preset) => preset.value === value);

export function periodOf<T extends string>(
  config: PeriodConfig<T>,
  preset: T,
  today = todayInSaoPaulo(),
): Period {
  const found =
    config.presets.find(({ value }) => value === preset) ??
    config.presets.find(({ value }) => value === config.fallback);
  return found ? found.period(today) : { from: '', to: '' };
}

export function matchPresetOf<T extends string>(
  config: PeriodConfig<T>,
  period: Period,
  today = todayInSaoPaulo(),
): T | undefined {
  return config.tieOrder.find((value) => {
    const candidate = periodOf(config, value, today);
    return candidate.from === period.from && candidate.to === period.to;
  });
}

export const presetPeriod = (preset: PeriodPreset, today = todayInSaoPaulo()): Period =>
  periodOf(REPORT_PERIODS, preset, today);

function previousPeriod({ from, to }: Period): Period {
  const days = daysBetween(from, to) + 1;
  return { from: addDays(from, -days), to: addDays(from, -1) };
}

const COMPARISON_LABELS = {
  '7': 'reports:period.versus.week',
  '30': 'reports:period.versus.days30',
  '365': 'reports:period.versus.year',
} as const satisfies Record<Exclude<PanelPreset, 'mes'>, string>;

export function comparison(preset: PanelPreset, period: Period): { period: Period; label: string } {
  if (preset === 'mes') {
    const end = addDays(period.from, -1);
    const start = monthStart(end);
    const sameDay = addDays(start, daysBetween(period.from, period.to));
    return {
      period: { from: start, to: sameDay < end ? sameDay : end },
      label: i18n.t('reports:period.versus.month', { month: formatMonthName(start) }),
    };
  }
  if (preset === '365') {
    return {
      period: { from: yearBefore(period.from), to: addDays(period.from, -1) },
      label: i18n.t(COMPARISON_LABELS[preset]),
    };
  }
  return { period: previousPeriod(period), label: i18n.t(COMPARISON_LABELS[preset]) };
}
