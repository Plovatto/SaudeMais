import { axisTop } from '@components/ui/chart-axis';
import { smoothPath } from '@components/ui/smooth-path';
import { cx } from '@lib/cx';
import type { AssistantChartCard } from '../assistant-types';
import { formatValue, seriesColor } from './card-format';
import { CardFrame } from './CardFrame';

type Series = AssistantChartCard['series'];

interface SeriesStyle {
  color: string;
  dashed: boolean;
}

type StyleOf = (index: number) => SeriesStyle;

const COMPARED_STYLE: SeriesStyle = { color: 'var(--text-muted)', dashed: true };

const styleFor =
  (comparison: boolean): StyleOf =>
  (index) =>
    comparison && index > 0 ? COMPARED_STYLE : { color: seriesColor(index), dashed: false };

function Legend({ series, styleOf }: { series: Series; styleOf: StyleOf }) {
  if (series.length < 2) return null;
  return (
    <ul aria-hidden className="text-text-secondary flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {series.map((line, index) => (
        <li key={`${line.label}-${index}`} className="flex items-center gap-1.5">
          {styleOf(index).dashed ? (
            <span className="w-3 border-t-2 border-dashed" style={{ borderColor: styleOf(index).color }} />
          ) : (
            <span className="size-2 rounded-full" style={{ backgroundColor: styleOf(index).color }} />
          )}
          {line.label}
        </li>
      ))}
    </ul>
  );
}

function Lines({ series, top, styleOf }: { series: Series; top: number; styleOf: StyleOf }) {
  const y = (value: number) => 100 - (value / top) * 100;
  return (
    <>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="motion-safe:animate-wipe-x absolute inset-0 size-full overflow-visible"
      >
        {series
          .map((line, index) => (
            <path
              key={`${line.label}-${index}`}
              d={smoothPath(
                line.points.map(
                  (point, at) => [(at / Math.max(line.points.length - 1, 1)) * 100, y(point.value)] as const,
                ),
              )}
              fill="none"
              stroke={styleOf(index).color}
              strokeDasharray={styleOf(index).dashed ? '4 4' : undefined}
              strokeWidth={styleOf(index).dashed ? '1.5' : '2'}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))
          .reverse()}
      </svg>
      {series.map((line, index) => {
        const last = line.points.at(-1);
        return last ? (
          <span
            key={`dot-${line.label}-${index}`}
            className="motion-safe:animate-badge absolute end-0 -mt-[4px] size-2 translate-x-1/2 rounded-full shadow-[0_0_0_2px_var(--surface)] motion-safe:[animation-delay:500ms]"
            style={{ top: `${y(last.value)}%`, backgroundColor: styleOf(index).color }}
          />
        ) : null;
      })}
    </>
  );
}

function Bars({ series, top, labels }: { series: Series; top: number; labels: string[] }) {
  return (
    <div className="absolute inset-0 flex items-end gap-1.5">
      {labels.map((label, at) => (
        <div key={`${label}-${at}`} className="flex h-full min-w-0 flex-1 items-end justify-center gap-0.5">
          {series.map((line, index) => (
            <div
              key={`${line.label}-${index}`}
              className="motion-safe:animate-grow max-w-4 min-w-0 flex-1 origin-bottom rounded-t-[4px] rounded-b-[1px]"
              style={{
                height: `${((line.points[at]?.value ?? 0) / top) * 100}%`,
                backgroundColor: seriesColor(index),
                animationDelay: `${at * 20}ms`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ChartCard({ card }: { card: AssistantChartCard }) {
  const labels = card.series[0]?.points.map((point) => point.label) ?? [];
  const peak = Math.max(0, ...card.series.flatMap((line) => line.points.map((point) => point.value)));
  const { step, top } = axisTop(peak);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => top - index * step);
  const edges = [labels[0], labels.length > 1 ? labels.at(-1) : undefined];
  const bars = card.kind === 'bar';
  const styleOf = styleFor(!bars && card.series.length === 2);
  return (
    <CardFrame title={card.title}>
      <Legend series={card.series} styleOf={styleOf} />
      <div aria-hidden className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <div className="text-text-muted flex h-32 flex-col justify-between text-end text-[0.6875rem] tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="-my-1.5 leading-3">
              {formatValue(tick, card.format)}
            </span>
          ))}
        </div>
        <div className="relative me-1 h-32">
          {ticks.map((tick) => (
            <div
              key={tick}
              className={cx('border-border absolute inset-x-0 border-t', tick > 0 && 'border-dashed')}
              style={{ top: `${100 - (tick / top) * 100}%` }}
            />
          ))}
          {bars ? (
            <Bars series={card.series} top={top} labels={labels} />
          ) : (
            <Lines series={card.series} top={top} styleOf={styleOf} />
          )}
        </div>
        <div
          className={cx(
            'text-text-muted col-start-2 mt-1.5 flex text-[0.6875rem]',
            bars ? 'gap-1.5 text-center' : 'justify-between gap-2',
          )}
        >
          {(bars ? labels : edges).map((label, index) => (
            <span key={index} className={cx('truncate', bars && 'min-w-0 flex-1')}>
              {label}
            </span>
          ))}
        </div>
      </div>
      <table className="sr-only">
        <caption>{card.title}</caption>
        <thead>
          <tr>
            <td />
            {card.series.map((line, index) => (
              <th key={`${line.label}-${index}`} scope="col">
                {line.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, at) => (
            <tr key={`${label}-${at}`}>
              <th scope="row">{label}</th>
              {card.series.map((line, index) => (
                <td key={`${line.label}-${index}`}>
                  {formatValue(line.points[at]?.value ?? 0, card.format)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </CardFrame>
  );
}
