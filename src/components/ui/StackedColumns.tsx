import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { formatCount } from '@lib/number';
import { Button } from './Button';
import { Drawer, DrawerBody } from './Drawer';
import { dataTable } from './styles';

export interface ChartSeries<K extends string> {
  key: K;
  label: string;
  swatch: string;
}

export interface ChartRow<K extends string> {
  key: string;
  label: string;
  axisLabel: string;
  values: Record<K, number>;
}

export interface StackedColumnsProps<K extends string> {
  label: string;
  rowHeader: string;
  series: readonly ChartSeries<K>[];
  rows: readonly ChartRow<K>[];
  table?: ReactNode;
}

const TICKS = 4;
const DENSE_ROWS = 31;
const STAGGER_MS = 20;
const STAGGER_SPAN_MS = 240;

const growDelay = (index: number, count: number) =>
  `${Math.round(index * Math.min(STAGGER_MS, STAGGER_SPAN_MS / Math.max(count - 1, 1)))}ms`;

function axisTop(max: number) {
  const raw = Math.max(1, max / TICKS);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((value) => value >= raw) ?? raw;
  return { step, top: step * Math.max(1, Math.ceil(max / step)) };
}

export function StackedColumns<K extends string>({
  label,
  rowHeader,
  series,
  rows,
  table,
}: StackedColumnsProps<K>) {
  const { t } = useTranslation();
  const [showTable, setShowTable] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const totalOf = (row: ChartRow<K>) => series.reduce((sum, { key }) => sum + row.values[key], 0);
  const totals = rows.map(totalOf);
  const peak = Math.max(0, ...totals);
  const { step, top } = axisTop(peak);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const peakRow = rows[totals.indexOf(peak)];
  const seriesTotals = series
    .map(({ key, label: seriesLabel }) => {
      const sum = rows.reduce((total, row) => total + row.values[key], 0);
      return `${seriesLabel}: ${formatCount(sum)}`;
    })
    .join('; ');
  const summary = peakRow
    ? t('chart.summary', {
        label,
        count: rows.length,
        series: seriesTotals,
        peak: formatCount(peak),
        place: peakRow.label,
      })
    : label;
  const activeRow = active === null ? undefined : rows[active];
  const axisLabels = new Set([0, Math.floor((rows.length - 1) / 2), rows.length - 1]);

  return (
    <div className="flex flex-col gap-4">
      <ul className="text-text-secondary flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem]">
        {series.map(({ key, label: seriesLabel, swatch }) => (
          <li key={key} className="flex items-center gap-2">
            <span aria-hidden className={cx('size-2.5 rounded-full', swatch)} />
            {seriesLabel}
          </li>
        ))}
      </ul>
      <div role="img" aria-label={summary} className="relative">
        <div className="relative ms-8 h-52 lg:h-60">
          {ticks.map((tick) => (
            <div
              key={tick}
              className={cx('border-border absolute inset-x-0 border-t', tick > 0 && 'border-dashed')}
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              <span className="text-text-muted absolute end-full me-2 -translate-y-1/2 text-xs tabular-nums">
                {formatCount(tick)}
              </span>
            </div>
          ))}
          <div
            key={rows.map((row) => row.key).join()}
            className={cx('absolute inset-0 flex items-end', rows.length > DENSE_ROWS ? 'gap-px' : 'gap-0.5')}
            onPointerLeave={(event) => {
              if (event.pointerType === 'mouse') setActive(null);
            }}
          >
            {rows.map((row, index) => (
              <div
                key={row.key}
                onPointerEnter={() => setActive(index)}
                onPointerDown={() => setActive(index)}
                className={cx(
                  'flex h-full min-w-0 flex-1 items-end justify-center rounded-t-[6px] transition-[opacity,background-color] duration-(--duration-fast)',
                  active === index && 'bg-surface-muted',
                  active !== null && active !== index && 'opacity-45',
                )}
              >
                <div
                  className="motion-safe:animate-grow flex w-full max-w-6 origin-bottom flex-col-reverse gap-0.5 overflow-hidden rounded-t-[6px] rounded-b-[2px]"
                  style={{
                    height: `${((totals[index] ?? 0) / top) * 100}%`,
                    animationDelay: growDelay(index, rows.length),
                  }}
                >
                  {series.map(({ key, swatch }) =>
                    row.values[key] > 0 ? (
                      <div
                        key={key}
                        className={cx('min-h-px basis-0 rounded-[3px]', swatch)}
                        style={{ flexGrow: row.values[key] }}
                      />
                    ) : null,
                  )}
                </div>
              </div>
            ))}
          </div>
          {activeRow && active !== null && (
            <div
              className="rounded-field border-border bg-surface text-text shadow-overlay pointer-events-none absolute top-0 z-10 flex w-44 flex-col gap-1 border px-3 py-2.5 text-xs"
              style={{
                left: `clamp(0px, calc(${((active + 0.5) / rows.length) * 100}% - 5.5rem), calc(100% - 11rem))`,
              }}
            >
              <p className="border-border mb-0.5 flex items-baseline justify-between gap-2 border-b pb-1.5">
                <span className="text-text-secondary">{activeRow.label}</span>
                <span className="font-[650] tabular-nums">{formatCount(totals[active] ?? 0)}</span>
              </p>
              {series.map(({ key, label: seriesLabel, swatch }) => (
                <p key={key} className="flex items-center gap-2">
                  <span aria-hidden className={cx('size-2 shrink-0 rounded-full', swatch)} />
                  <span className="text-text-secondary flex-1">{seriesLabel}</span>
                  <span className="font-semibold tabular-nums">{formatCount(activeRow.values[key])}</span>
                </p>
              ))}
            </div>
          )}
        </div>
        <div className="text-text-muted relative ms-8 mt-2 h-4 text-xs">
          {rows.map((row, index) =>
            axisLabels.has(index) ? (
              <span
                key={row.key}
                className={cx(
                  'absolute whitespace-nowrap',
                  index === 0 ? 'start-0' : index === rows.length - 1 ? 'end-0' : '-translate-x-1/2',
                )}
                style={
                  index === 0 || index === rows.length - 1
                    ? undefined
                    : { left: `${((index + 0.5) / rows.length) * 100}%` }
                }
              >
                {row.axisLabel}
              </span>
            ) : null,
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        aria-haspopup="dialog"
        onClick={() => setShowTable(true)}
        className="-ms-3 self-start"
      >
        {t('actions.viewTable')}
      </Button>
      <Drawer side wide open={showTable} onClose={() => setShowTable(false)} title={label}>
        <DrawerBody>
          <div className={dataTable.scroll}>
            {table ?? (
              <table className={dataTable.table}>
                <caption className="sr-only">{label}</caption>
                <thead>
                  <tr>
                    <th scope="col" className={cx(dataTable.cell, dataTable.head, 'text-start')}>
                      {rowHeader}
                    </th>
                    {series.map(({ key, label: seriesLabel }) => (
                      <th key={key} scope="col" className={cx(dataTable.cell, dataTable.head, 'text-end')}>
                        {seriesLabel}
                      </th>
                    ))}
                    <th scope="col" className={cx(dataTable.cell, dataTable.head, 'text-end')}>
                      {t('chart.total')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={row.key} className={dataTable.row}>
                      <th
                        scope="row"
                        className={cx(
                          dataTable.cell,
                          dataTable.body,
                          'text-start font-medium whitespace-nowrap',
                        )}
                      >
                        {row.label}
                      </th>
                      {series.map(({ key }) => (
                        <td
                          key={key}
                          className={cx(
                            dataTable.cell,
                            dataTable.body,
                            'text-end tabular-nums',
                            row.values[key] === 0 && dataTable.zero,
                          )}
                        >
                          {formatCount(row.values[key])}
                        </td>
                      ))}
                      <td
                        className={cx(dataTable.cell, dataTable.body, 'text-end font-semibold tabular-nums')}
                      >
                        {formatCount(totals[index] ?? 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </DrawerBody>
      </Drawer>
    </div>
  );
}
