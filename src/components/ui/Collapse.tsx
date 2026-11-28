import type { ReactNode } from 'react';
import { cx } from '@lib/cx';

export const revealDown = 'motion-safe:animate-reveal-down';

export const detailsReveal = '[&[open]>*:not(summary)]:motion-safe:animate-reveal-down';

export interface CollapseProps {
  open: boolean;
  children: ReactNode;
  id?: string;
  className?: string;
}

export function Collapse({ open, children, id, className }: CollapseProps) {
  return (
    <div id={id} hidden={!open} className={cx(open && revealDown, className)}>
      {children}
    </div>
  );
}
