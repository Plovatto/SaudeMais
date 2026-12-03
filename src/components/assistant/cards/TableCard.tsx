import { useRef } from 'react';
import { dataTable } from '@components/ui/styles';
import { scrollFadeClass, useScrollFade } from '@hooks/useScrollFade';
import { cx } from '@lib/cx';
import type { AssistantTableCard } from '../assistant-types';
import { formatColumnCell } from './card-format';
import { CardFrame } from './CardFrame';

const CELL = cx(dataTable.cell, 'px-2 sm:px-2 lg:px-2');

export function TableCard({ card }: { card: AssistantTableCard }) {
  const numeric = (key: string) => card.rows.some((row) => typeof row[key] === 'number');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fade = useScrollFade(scrollRef, true, card.rows);
  return (
    <CardFrame title={card.title}>
      <div
        ref={scrollRef}
        data-fade={fade}
        tabIndex={fade ? 0 : undefined}
        role={fade ? 'group' : undefined}
        aria-label={fade ? card.title : undefined}
        className={cx(
          scrollFadeClass,
          'focus-visible:outline-focus -mx-3.5 max-w-[calc(100%+1.75rem)] [scrollbar-width:thin] overflow-x-auto overscroll-x-contain px-1.5 pb-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2',
        )}
      >
        <table className={dataTable.table}>
          <caption className="sr-only">{card.title}</caption>
          <thead>
            <tr>
              {card.columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cx(
                    CELL,
                    dataTable.head,
                    'align-bottom leading-tight tracking-normal text-balance whitespace-normal normal-case',
                    numeric(column.key) ? 'text-end' : 'text-start',
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {card.rows.map((row, index) => (
              <tr key={index} className={dataTable.row}>
                {card.columns.map((column) => (
                  <td
                    key={column.key}
                    className={cx(
                      CELL,
                      'text-text py-2.5',
                      numeric(column.key) ? 'text-end whitespace-nowrap tabular-nums' : 'min-w-36 text-start',
                      row[column.key] === null && dataTable.zero,
                    )}
                  >
                    {formatColumnCell(row[column.key] ?? null, column)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CardFrame>
  );
}
