import { useId } from 'react';
import { AnimatedNumber } from '@components/ui';
import { cx } from '@lib/cx';
import { formatCount, formatPercent } from '@lib/number';

export interface DonutPart {
  key: string;
  label: string;
  value: number;
  swatch: string;
  stroke?: string;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 2.4;
const RING = 10;

const share = (value: number, total: number) => (total === 0 ? 0 : value / total);

export function StatusDonut({
  parts,
  total,
  center,
}: {
  parts: readonly DonutPart[];
  total: number;
  center: string;
}) {
  const sweep = useId();
  const lengths = parts.map(({ value }) => share(value, total) * CIRCUMFERENCE);
  const arcs = parts.map((part, index) => ({
    ...part,
    length: Math.max((lengths[index] ?? 0) - GAP, 0),
    offset: lengths.slice(0, index).reduce((sum, length) => sum + length, 0),
  }));
  const first = parts[0];
  const summary = parts
    .map(({ label, value }) => `${label}: ${formatPercent(share(value, total))}`)
    .join(', ');

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div role="img" aria-label={summary} className="relative my-auto size-44 shrink-0 self-center">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90">
          <mask id={sweep}>
            <circle
              key={arcs.map(({ length }) => length.toFixed(2)).join()}
              r={RADIUS}
              cx="50"
              cy="50"
              fill="none"
              strokeWidth={RING + 2}
              stroke="white"
              pathLength={1}
              strokeDasharray="1"
              className="motion-safe:animate-draw"
            />
          </mask>
          <circle r={RADIUS} cx="50" cy="50" fill="none" strokeWidth={RING} stroke="var(--surface-strong)" />
          <g mask={`url(#${sweep})`}>
            {arcs.map(({ key, stroke, value, length, offset: start }) =>
              stroke && value > 0 ? (
                <circle
                  key={key}
                  r={RADIUS}
                  cx="50"
                  cy="50"
                  fill="none"
                  strokeWidth={RING}
                  stroke={stroke}
                  strokeDasharray={`${length.toFixed(2)} ${(CIRCUMFERENCE - length).toFixed(2)}`}
                  strokeDashoffset={(-start).toFixed(2)}
                />
              ) : null,
            )}
          </g>
        </svg>
        <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-text text-[1.75rem]/[1.1] font-[650] tracking-[-0.02em] tabular-nums">
            <AnimatedNumber value={share(first?.value ?? 0, total)} format={formatPercent} />
          </span>
          <span className="text-text-muted text-[0.71875rem]">{center}</span>
        </div>
      </div>
      <ul data-cascade className="border-border flex flex-col gap-2.5 border-t pt-4 text-[0.84375rem]">
        {parts.map(({ key, label, value, swatch }) => (
          <li key={key} className="flex items-center gap-2.5">
            <span aria-hidden className={cx('size-2.5 shrink-0 rounded-full', swatch)} />
            <span className="text-text min-w-0 flex-1">{label}</span>
            <span className="text-text font-[650] tabular-nums">{formatCount(value)}</span>
            <span className="text-text-muted w-12 text-end text-[0.78125rem] tabular-nums">
              {formatPercent(share(value, total))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
