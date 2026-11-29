import type { ReactNode } from 'react';
import { cx } from '@lib/cx';
import { footerBar } from './styles';

export function CardFooter({ children }: { children: ReactNode }) {
  return (
    <div className={cx(footerBar, 'mt-auto flex flex-wrap items-center justify-end gap-3 px-3 py-2 lg:px-4')}>
      {children}
    </div>
  );
}
