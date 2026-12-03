import { useRef, type ReactNode } from 'react';
import { useLevelColumns } from '@hooks/useLevelColumns';
import { cx } from '@lib/cx';

const column = 'home-column flex min-w-0 flex-col gap-4 lg:gap-5 @max-[880px]/columns:contents';

export const homeLead = '@max-[880px]/columns:-order-1';

const columns = cx(
  'grid grid-cols-1 gap-4 lg:gap-5',
  '@min-[880px]/columns:grid-cols-[minmax(0,1fr)_360px]',
  '@min-[880px]/columns:[&_.level-row]:py-[calc(--spacing(3.5)+var(--row-extra,0px)/2)]',
);

export function HomeColumns({
  main,
  side,
  stretch = false,
}: {
  main: ReactNode;
  side: ReactNode;
  stretch?: boolean;
}) {
  const grid = useRef<HTMLDivElement>(null);
  useLevelColumns(grid);
  return (
    <div data-cascade className="@container/columns">
      <div ref={grid} className={cx(columns, stretch ? 'items-stretch' : 'items-start')}>
        <div data-cascade className={column}>
          {main}
        </div>
        <div data-cascade className={column}>
          {side}
        </div>
      </div>
    </div>
  );
}
