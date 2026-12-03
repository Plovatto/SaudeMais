import type { ReactNode } from 'react';
import { Swap } from '@components/ui';
import { cx } from '@lib/cx';

interface DemoFrameProps {
  lap: number;
  className?: string;
  children: ReactNode;
}

export function DemoFrame({ lap, className, children }: DemoFrameProps) {
  return (
    <Swap state={String(lap)} sequential>
      <div key={lap} className={cx('flex w-full flex-col', className)}>
        {children}
      </div>
    </Swap>
  );
}
