import { useRef, type ReactNode } from 'react';
import { useLevelColumns } from '@hooks/useLevelColumns';
import { cx } from '@lib/cx';

const column = 'home-column flex min-w-0 flex-col gap-4 lg:gap-5';

const columns = cx(
  'grid grid-cols-1 items-start gap-4 lg:gap-5',
  '@min-[880px]/home:grid-cols-[minmax(0,1fr)_360px]',
  '@min-[880px]/home:[&_.level-row]:py-[calc(--spacing(3.5)+var(--row-extra,0px)/2)]',
);

export function HomeColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);
  useLevelColumns(grid);
  return (
    <div data-cascade className="@container/home">
      <div ref={grid} className={columns}>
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
