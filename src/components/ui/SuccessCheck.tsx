import { cx } from '@lib/cx';
import { softTones } from './styles';

export function SuccessCheck({ label, className }: { label: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cx(
        softTones.success,
        'motion-safe:animate-pop grid size-16 shrink-0 place-items-center rounded-full',
        className,
      )}
    >
      <CheckMark className="size-1/2" />
    </span>
  );
}

export function CheckMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        pathLength={1}
        strokeDasharray="1"
        className="motion-safe:animate-check"
      />
    </svg>
  );
}
