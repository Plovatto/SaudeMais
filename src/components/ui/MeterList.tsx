import type { ReactNode } from 'react';
import { cx } from '@lib/cx';
import { AnimatedNumber } from './AnimatedNumber';
import { staggerDelay } from './stagger';

export interface MeterItem {
  key: string;
  label: ReactNode;
  value: number;
}

export interface MeterListProps {
  label: string;
  items: readonly MeterItem[];
  max: number;
}

export function MeterBar({ share, className }: { share: number; className?: string | undefined }) {
  return (
    <div aria-hidden className="bg-surface-strong h-1.5 overflow-hidden rounded-full">
      <div
        key={share}
        className={cx('bg-chart-1 motion-safe:animate-grow-x h-full origin-left rounded-full', className)}
        style={{ width: `${Math.min(Math.max(share, 0), 1) * 100}%` }}
      />
    </div>
  );
}

export function MeterList({ label, items, max }: MeterListProps) {
  return (
    <ul aria-label={label} className="flex flex-col gap-3.5 [--stagger-start:120ms] [--stagger-step:80ms]">
      {items.map(({ key, label: itemLabel, value }, index) => (
        <li key={key} className="flex flex-col gap-1.5">
          <div className="text-text flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0">{itemLabel}</span>
            <span className="font-semibold tabular-nums">
              <AnimatedNumber value={value} />
            </span>
          </div>
          <MeterBar share={max > 0 ? value / max : 0} className={staggerDelay(index)} />
        </li>
      ))}
    </ul>
  );
}
