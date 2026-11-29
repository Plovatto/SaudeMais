import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { Button, Card, IconButton, SlidingIndicator } from '@components/ui';
import { cx } from '@lib/cx';
import { dayTile, formatLongDay, formatMonth, middayOf } from '@lib/date';

const stepButton = 'border-border-strong can-hover:bg-surface-muted border';

export interface WeekStripProps {
  days: readonly string[];
  selected: string;
  today: string;
  countOf: (day: string) => number | undefined;
  onSelect: (day: string) => void;
  onStep: (weeks: number) => void;
  onToday: () => void;
  isSelectable?: (day: string) => boolean;
  canStepBack?: boolean;
  canStepForward?: boolean;
}

export function WeekStrip({
  days,
  selected,
  today,
  countOf,
  onSelect,
  onStep,
  onToday,
  isSelectable = () => true,
  canStepBack = true,
  canStepForward = true,
}: WeekStripProps) {
  const { t } = useTranslation('doctorAgenda');
  return (
    <Card
      as="section"
      variant="plain"
      aria-label={t('week.label')}
      className="flex flex-col gap-3 p-3 lg:p-4"
    >
      <div className="flex items-center gap-3">
        <p className="text-text flex-1 font-semibold">{formatMonth(middayOf(selected))}</p>
        <div role="group" aria-label={t('week.navigate')} className="flex items-center gap-1.5">
          <IconButton
            label={t('week.previous')}
            icon={<LuChevronLeft />}
            className={stepButton}
            disabled={!canStepBack}
            onClick={() => onStep(-1)}
          />
          <Button variant="secondary" size="sm" className="lg:min-h-9" onClick={onToday}>
            {t('week.today')}
          </Button>
          <IconButton
            label={t('week.next')}
            icon={<LuChevronRight />}
            className={stepButton}
            disabled={!canStepForward}
            onClick={() => onStep(1)}
          />
        </div>
      </div>
      <div className="relative isolate">
        <div aria-hidden className="absolute inset-0 -z-10 grid grid-cols-7 gap-1.5">
          {days.map((day) => (
            <span
              key={day}
              className={cx('rounded-tile bg-surface-muted', !isSelectable(day) && 'opacity-40')}
            />
          ))}
        </div>
        <SlidingIndicator
          index={days.indexOf(selected)}
          count={days.length}
          gap={6}
          className="rounded-tile bg-role-strong shadow-button -z-10 forced-color-adjust-none forced-colors:bg-[Highlight]"
        />
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((day) => {
            const count = countOf(day);
            const on = day === selected;
            const { weekday, day: number } = dayTile(middayOf(day));
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                aria-current={day === today ? 'date' : undefined}
                disabled={!isSelectable(day)}
                onClick={() => onSelect(day)}
                className={cx(
                  'rounded-tile flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 border px-1 py-2 transition-[color,border-color] duration-(--duration-base) ease-in-out disabled:cursor-not-allowed disabled:opacity-40',
                  on
                    ? 'text-on-role border-transparent forced-colors:text-[HighlightText]'
                    : cx(
                        'can-hover:border-border-strong',
                        day === today ? 'border-role-strong text-role-text' : 'border-border text-text',
                      ),
                )}
              >
                <span
                  className={cx(
                    'text-[0.65625rem] font-semibold tracking-[0.04em] uppercase',
                    !on && day !== today && 'text-text-muted',
                  )}
                >
                  {weekday}
                </span>{' '}
                <b className="text-lg/none font-semibold tabular-nums">{number}</b>
                <span className="sr-only">
                  {`, ${formatLongDay(middayOf(day))}${count === undefined ? '' : `, ${t('appointments', { count })}`}`}
                </span>
                <i
                  aria-hidden
                  className={cx(
                    'size-1.5 rounded-full',
                    count ? (on ? 'bg-on-role' : 'bg-role-strong') : 'bg-transparent',
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
