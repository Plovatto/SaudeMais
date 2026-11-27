import { cx } from '@lib/cx';

export interface SlidingIndicatorProps {
  index: number;
  count: number;
  gap: number;
  inset?: number;
  className?: string;
}

export function SlidingIndicator({ index, count, gap, inset = 0, className }: SlidingIndicatorProps) {
  if (index < 0) return null;
  return (
    <span
      aria-hidden
      data-sliding-indicator
      className={cx(
        'ease-in-out-cubic pointer-events-none absolute transition-transform duration-(--duration-base)',
        className,
      )}
      style={{
        insetBlock: inset,
        insetInlineStart: inset,
        width: `calc((100% - ${inset * 2}px - ${(count - 1) * gap}px) / ${count})`,
        transform: `translateX(calc(${index} * (100% + ${gap}px)))`,
      }}
    />
  );
}
