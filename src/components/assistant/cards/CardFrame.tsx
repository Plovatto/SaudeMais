import type { ReactNode } from 'react';
import { cx } from '@lib/cx';

export interface CardFrameProps {
  title?: string | undefined;
  aside?: ReactNode;
  className?: string | undefined;
  children: ReactNode;
}

export function CardFrame({ title, aside, className, children }: CardFrameProps) {
  return (
    <section
      aria-label={title}
      className={cx(
        'rounded-tile border-border bg-surface shadow-card flex max-w-full min-w-0 flex-col gap-3 overflow-hidden border p-3.5',
        className,
      )}
    >
      {(title || aside) && (
        <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          {title && <h3 className="text-text text-[0.875rem] leading-snug font-semibold">{title}</h3>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
