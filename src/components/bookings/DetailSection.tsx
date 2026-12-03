import { useId, type ReactNode } from 'react';
import { tile } from '@components/ui/styles';
import { cx } from '@lib/cx';

interface DetailSectionProps {
  icon: ReactNode;
  title: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}

export function DetailSection({ icon, title, aside, children }: DetailSectionProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="border-border bg-surface rounded-tile flex flex-col gap-3 border p-4"
    >
      <header className="flex min-h-8 items-center gap-2.5">
        <span aria-hidden className={cx(tile, 'size-8 rounded-[10px] [&_svg]:size-4')}>
          {icon}
        </span>
        <h3 id={titleId} className="text-text min-w-0 flex-1 text-sm font-semibold">
          {title}
        </h3>
        {aside}
      </header>
      {children}
    </section>
  );
}
