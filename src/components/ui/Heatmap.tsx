import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { intlLocale } from '@lib/intl';
import { formatCount } from '@lib/number';
import { Button } from './Button';

export interface HeatmapAxis {
  key: string;
  label: string;
  short: string;
}

export interface HeatmapProps {
  label: string;
  rowHeader: string;
  rows: readonly HeatmapAxis[];
  columns: readonly HeatmapAxis[];
  values: readonly (readonly number[])[];
  describe: (value: number) => string;
  peakLabel: string;
}

type Cell = readonly [number, number];

const SHADES = [24, 40, 58, 78, 100];

const shade = (value: number, max: number) =>
  value <= 0 || max <= 0 ? 0 : Math.min(SHADES.length, Math.ceil((value / max) * SHADES.length));

const WAVE_STEP_MS = 12;
const WAVE_MAX_MS = 300;

const waveDelay = (row: number, column: number) =>
  `${Math.min((row + column) * WAVE_STEP_MS, WAVE_MAX_MS)}ms`;

const fill = (level: number) =>
  level === 0 ? undefined : `color-mix(in oklab, var(--chart-1) ${SHADES[level - 1]}%, var(--surface))`;

const MOVES: Record<string, (cell: Cell, rows: number, columns: number) => Cell> = {
  ArrowRight: ([row, column], _rows, columns) => [row, Math.min(columns - 1, column + 1)],
  ArrowLeft: ([row, column]) => [row, Math.max(0, column - 1)],
  ArrowDown: ([row, column], rows) => [Math.min(rows - 1, row + 1), column],
  ArrowUp: ([row, column]) => [Math.max(0, row - 1), column],
  Home: ([row]) => [row, 0],
  End: ([row], _rows, columns) => [row, columns - 1],
};

const JUMPS: Record<string, (rows: number, columns: number) => Cell> = {
  Home: () => [0, 0],
  End: (rows, columns) => [rows - 1, columns - 1],
};

const clampCell = ([row, column]: Cell, rows: number, columns: number): Cell => [
  Math.max(0, Math.min(row, rows - 1)),
  Math.max(0, Math.min(column, columns - 1)),
];

function peakOf(values: readonly (readonly number[])[]): { cell: Cell; value: number } {
  let peak: { cell: Cell; value: number } = { cell: [0, 0], value: 0 };
  values.forEach((line, row) =>
    line.forEach((value, column) => {
      if (value > peak.value) peak = { cell: [row, column], value };
    }),
  );
  return peak;
}

export function Heatmap({ label, rowHeader, rows, columns, values, describe, peakLabel }: HeatmapProps) {
  const { t } = useTranslation();
  const tableRef = useRef<HTMLTableElement>(null);
  const peak = peakOf(values);
  const [focusState, setFocus] = useState<Cell>(peak.cell);
  const [activeState, setActive] = useState<Cell | null>(null);
  const focus = clampCell(focusState, rows.length, columns.length);
  const active =
    activeState && activeState[0] < rows.length && activeState[1] < columns.length ? activeState : null;
  const [showValues, setShowValues] = useState(false);
  const valueAt = ([row, column]: Cell) => values[row]?.[column] ?? 0;
  const place = ([row, column]: Cell) => `${rows[row]?.label}, ${columns[column]?.label}`;
  const readout = active
    ? t('chart.readout', {
        place: place(active),
        value: describe(valueAt(active)).toLocaleLowerCase(intlLocale()),
      })
    : t('chart.peak', { label: peakLabel, place: place(peak.cell), value: describe(peak.value) });

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const jump = event.ctrlKey || event.metaKey ? JUMPS[event.key] : undefined;
    const move = MOVES[event.key];
    if (!jump && !move) return;
    event.preventDefault();
    const next = jump ? jump(rows.length, columns.length) : move!(focus, rows.length, columns.length);
    setFocus(next);
    setActive(next);
    tableRef.current?.querySelector<HTMLElement>(`[data-cell="${next[0]}-${next[1]}"]`)?.focus();
  };

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div
          aria-hidden
          className="text-text-muted motion-safe:animate-fade flex items-center gap-1.5 text-xs motion-safe:[animation-delay:var(--duration-base)]"
        >
          <span>{t('chart.less')}</span>
          {[0, ...SHADES.map((_, index) => index + 1)].map((level) => (
            <span
              key={level}
              className={cx('size-3 rounded-[4px]', level === 0 && 'bg-surface-strong')}
              style={{ background: fill(level) }}
            />
          ))}
          <span>{t('chart.more')}</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={showValues}
          onClick={() => setShowValues((shown) => !shown)}
          className="-me-3"
        >
          {t(showValues ? 'chart.hideValues' : 'chart.showValues')}
        </Button>
      </div>
      <p className="text-text-secondary min-h-5 text-[0.8125rem] tabular-nums">{readout}</p>
      <div className="-mx-1 flex-1 overflow-x-auto px-1 pb-1">
        <table
          ref={tableRef}
          role="grid"
          onKeyDown={onKeyDown}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setActive(null);
          }}
          className="h-full w-full min-w-[18rem] table-fixed border-separate border-spacing-1 text-xs"
        >
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-9 sm:w-11">
                <span className="sr-only">{rowHeader}</span>
              </th>
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  scope="col"
                  className="text-text-muted pb-1 text-center font-normal whitespace-nowrap tabular-nums"
                >
                  <span aria-hidden className={cx(index % 2 === 1 && 'max-sm:invisible')}>
                    {column.short}
                  </span>
                  <span className="sr-only">{column.label}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row.key}>
                <th
                  scope="row"
                  className="text-text-secondary pe-1.5 text-start font-normal whitespace-nowrap"
                >
                  <span aria-hidden>{row.short}</span>
                  <span className="sr-only">{row.label}</span>
                </th>
                {columns.map((column, columnIndex) => {
                  const cell: Cell = [rowIndex, columnIndex];
                  const value = valueAt(cell);
                  const level = shade(value, peak.value);
                  const focused = focus[0] === rowIndex && focus[1] === columnIndex;
                  const lit = active?.[0] === rowIndex && active[1] === columnIndex;
                  return (
                    <td
                      key={column.key}
                      role="gridcell"
                      style={{ animationDelay: waveDelay(rowIndex, columnIndex) }}
                      data-cell={`${rowIndex}-${columnIndex}`}
                      tabIndex={focused ? 0 : -1}
                      onFocus={() => {
                        setFocus(cell);
                        setActive(cell);
                      }}
                      onPointerEnter={() => setActive(cell)}
                      onPointerDown={() => setActive(cell)}
                      className="focus-visible:outline-focus motion-safe:animate-cell relative h-6 rounded-[8px] p-0 focus-visible:outline-2 focus-visible:outline-offset-1 sm:h-7"
                    >
                      <span className="sr-only">{describe(value)}</span>
                      <span
                        aria-hidden
                        className={cx(
                          'absolute inset-0 grid place-items-center rounded-[8px] font-semibold tabular-nums transition-[background-color,color,box-shadow] [transition-duration:var(--duration-base),var(--duration-base),var(--duration-fast)]',
                          level === 0 && 'bg-surface-strong',
                          level >= 4 ? 'text-surface' : 'text-text',
                          lit && 'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--text-muted)]',
                        )}
                        style={{ backgroundColor: fill(level) }}
                      >
                        {showValues && value > 0 ? formatCount(value) : null}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
