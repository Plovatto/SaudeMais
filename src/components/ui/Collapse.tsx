import type { ReactNode } from 'react';
import { cx } from '@lib/cx';
import { Reveal } from './Reveal';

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
    <Reveal value={open || null}>
      {() => (
        <div id={id} className={cx(revealDown, className)}>
          {children}
        </div>
      )}
    </Reveal>
  );
}
