import type { DropdownOption } from '@components/ui';
import { formatClock } from '@lib/time-of-day';
import { STEP } from './schedule-schema';

export interface TimeOptions {
  values: ReadonlySet<number>;
  options: readonly DropdownOption[];
}

export const timeOption = (minutes: number): DropdownOption => ({
  value: String(minutes),
  label: formatClock(minutes),
});

export function timeOptions(from: number, to: number): TimeOptions {
  const values = Array.from(
    { length: Math.max(0, (to - from) / STEP + 1) },
    (_value, step) => from + step * STEP,
  );
  return { values: new Set(values), options: values.map(timeOption) };
}
