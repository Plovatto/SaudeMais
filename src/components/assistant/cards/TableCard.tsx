import { dataTable } from '@components/ui/styles';
import { cx } from '@lib/cx';
import type { AssistantTableCard } from '../assistant-types';
import { formatCell, formatDeltaCell, isDeltaColumn } from './card-format';
import { CardFrame } from './CardFrame';

export function TableCard({ card }: { card: AssistantTableCard }) {
  const numeric = (key: string) => card.rows.some((row) => typeof row[key] === 'number');
  return (
    <CardFrame title={card.title}>
      <div className={cx(dataTable.scroll, '-mx-3.5 px-1.5')}>
        <table className={dataTable.table}>
          <caption className="sr-only">{card.title}</caption>
          <thead>
            <tr>
              {card.columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cx(
                    dataTable.cell,
                    dataTable.head,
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
                      dataTable.cell,
                      'text-text py-2.5',
                      numeric(column.key) ? 'text-end tabular-nums' : 'text-start',
                      row[column.key] === null && dataTable.zero,
                    )}
                  >
                    {(isDeltaColumn(column.key) ? formatDeltaCell : formatCell)(
                      row[column.key] ?? null,
                      column.format,
                    )}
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
