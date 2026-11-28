import { cx } from '@lib/cx';

const shimmer =
  'motion-safe:before:absolute motion-safe:before:inset-0 motion-safe:before:bg-linear-to-r motion-safe:before:from-transparent motion-safe:before:via-surface/80 motion-safe:before:to-transparent motion-safe:before:animate-shimmer';

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-reveal
      className={cx('rounded-field bg-border/80 relative block overflow-hidden', shimmer, className)}
    />
  );
}
