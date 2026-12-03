import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { scrollFadeClass, useScrollFade } from '@hooks/useScrollFade';
import { staggerChildren } from '@components/ui';
import { dataTable } from '@components/ui/styles';
import { cx } from '@lib/cx';

export interface ReportRow {
  key: string;
  header: ReactNode;
  cells: readonly ReactNode[];
}

export interface ReportTableProps {
  label: string;
  rowHeader: string;
  columns: readonly string[];
  rows: readonly ReportRow[];
  total?: readonly ReactNode[] | undefined;
  align?: readonly ColumnAlign[] | undefined;
}

export type ColumnAlign = 'start' | 'end';

const alignClass = (align: ColumnAlign | undefined) =>
  align === 'start' ? 'min-w-40 text-start' : 'text-end tabular-nums';

const sticky = 'max-lg:sticky max-lg:start-0 max-lg:z-[1]';

const plain = (value: ReactNode) => (typeof value === 'string' || typeof value === 'number' ? value : '');

const empty = (value: ReactNode) => value === '0' || value === '—';

const signatureOf = (rows: readonly ReportRow[], total: readonly ReactNode[] | undefined) =>
  [
    ...rows.map(({ key, cells }) => `${key}:${cells.map(plain).join()}`),
    (total ?? []).map(plain).join(),
  ].join('|');

export function ReportTable({ label, rowHeader, columns, rows, total, align }: ReportTableProps) {
  const { t } = useTranslation(['reports', 'common']);
  const signature = signatureOf(rows, total);
  const frameRef = useRef<HTMLDivElement>(null);
  const fade = useScrollFade(frameRef, true, signature);
  return (
    <div
      ref={frameRef}
      data-fade={fade}
      tabIndex={0}
      role="region"
      aria-label={t('table.label', { label })}
      className={cx(
        dataTable.frame,
        dataTable.scroll,
        scrollFadeClass,
        'focus-visible:outline-focus focus-visible:outline-2 focus-visible:-outline-offset-2',
      )}
    >
      <table className={dataTable.table}>
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            <th scope="col" className={cx(dataTable.cell, dataTable.head, sticky, 'bg-surface text-start')}>
              {rowHeader}
            </th>
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={cx(
                  dataTable.cell,
                  dataTable.head,
                  align?.[index] === 'start' ? 'text-start' : 'text-end',
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody key={signature} className={staggerChildren('row')}>
          {rows.map(({ key, header, cells }) => (
            <tr key={key} className={dataTable.row}>
              <th
                scope="row"
                className={cx(
                  dataTable.cell,
                  dataTable.body,
                  sticky,
                  'bg-surface can-hover:group-hover:bg-surface-muted text-start font-medium whitespace-nowrap transition-colors duration-(--duration-fast)',
                )}
              >
                {header}
              </th>
              {cells.map((value, index) => (
                <td
                  key={columns[index]}
                  className={cx(
                    dataTable.cell,
                    dataTable.body,
                    alignClass(align?.[index]),
                    empty(value) && dataTable.zero,
                  )}
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {total && (
          <tfoot key={`total-${signature}`} className="motion-safe:animate-fade-quick">
            <tr className={dataTable.total}>
              <th scope="row" className={cx(dataTable.cell, sticky, 'text-start')}>
                {t('common:chart.total')}
              </th>
              {total.map((value, index) => (
                <td key={columns[index]} className={cx(dataTable.cell, 'text-end tabular-nums')}>
                  {value}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
