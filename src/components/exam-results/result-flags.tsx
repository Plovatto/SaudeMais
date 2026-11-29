import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { LuOctagonAlert } from 'react-icons/lu';
import type { StatusChipProps } from '@components/ui';
import { formatMeasurement } from '@lib/number';
import type { ResultItem } from './ResultVersion';

type Flag = ResultItem['flag'];

interface FlagDisplay {
  tone: StatusChipProps['tone'];
  dot: string;
  icon?: ReactNode;
}

export const flags: Record<Flag, FlagDisplay> = {
  normal: { tone: 'success', dot: 'bg-success-text' },
  low: { tone: 'warning', dot: 'bg-warning-text' },
  high: { tone: 'danger', dot: 'bg-danger' },
  critical: {
    tone: 'danger',
    dot: 'bg-[color-mix(in_oklab,var(--danger)_65%,var(--text))]',
    icon: <LuOctagonAlert />,
  },
};

export const FLAG_ORDER = Object.keys(flags) as Flag[];

export const flagLabel = (t: TFunction<'results'>, flag: Flag) => t(`flags.${flag}`);

export const flagCount = (t: TFunction<'results'>, flag: Flag, count: number) =>
  t(`flagCount.${flag}`, { count });

export const formatResultValue = (value: ResultItem['value']) =>
  typeof value === 'number' ? formatMeasurement(value) : value;
