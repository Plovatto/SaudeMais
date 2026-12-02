import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cascade } from '@lib/cascade';
import { MOTION_MS } from '@lib/motion';

export const PAGE_CASCADE_START = MOTION_MS.fast / 2;

export function PageShell({ children }: { children: ReactNode }) {
  const shell = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = shell.current;
    return node ? cascade(node, { start: PAGE_CASCADE_START }) : undefined;
  }, []);

  return (
    <div ref={shell} data-shell>
      {children}
    </div>
  );
}
