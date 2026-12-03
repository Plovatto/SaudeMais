import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { Card, IconButton, SlidingIndicator } from '@components/ui';
import { iconButton, segment } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { dayTile, formatLongDay, formatMonth, middayOf } from '@lib/date';

const stepButton = 'size-9 rounded-full lg:size-8';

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
  const counts = days.map(countOf);
  const total = counts.every((count) => count !== undefined)
    ? counts.reduce<number>((sum, count) => sum + (count ?? 0), 0)
    : undefined;
  return (
    <Card
      as="section"
      variant="plain"
      aria-label={t('week.label')}
      className="flex flex-col gap-3.5 p-3 lg:gap-4 lg:p-4"
    >
      <div className="flex items-center gap-3 ps-1">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-text text-[0.9375rem] font-semibold tracking-[-0.01em] lg:text-base">
            {formatMonth(middayOf(selected))}
          </p>
          <p className="text-text-muted min-h-4 text-xs tabular-nums">
            {total !== undefined && t('week.total', { count: total })}
          </p>
        </div>
        <div
          role="group"
          aria-label={t('week.navigate')}
          className={cx(segment.track, 'flex shrink-0 items-center gap-0.5')}
        >
          <IconButton
            label={t('week.previous')}
            icon={<LuChevronLeft />}
            className={stepButton}
            disabled={!canStepBack}
            onClick={() => onStep(-1)}
          />
          <button
            type="button"
            onClick={onToday}
            className={cx(
              iconButton,
              'h-9 w-auto rounded-full px-3 text-[0.8125rem] font-semibold lg:h-8',
              days.includes(today) ? 'text-text-secondary' : 'text-role-text',
            )}
          >
            {t('week.today')}
          </button>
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
        <SlidingIndicator
          index={days.indexOf(selected)}
          count={days.length}
          gap={4}
          className="rounded-tile bg-role-strong -z-10 shadow-[0_8px_18px_-10px_var(--role-glow)] forced-color-adjust-none forced-colors:bg-[Highlight]"
        />
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, index) => {
            const count = counts[index];
            const on = day === selected;
            const isToday = day === today;
            const { weekday, day: number } = dayTile(middayOf(day));
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                aria-current={isToday ? 'date' : undefined}
                disabled={!isSelectable(day)}
                onClick={() => onSelect(day)}
                className={cx(
                  'rounded-tile flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-1 px-1 py-2 transition-[color,background-color] duration-(--duration-fast) ease-(--ease-hover) disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-[76px]',
                  on
                    ? 'text-on-role forced-colors:text-[HighlightText]'
                    : cx('can-hover:bg-surface-muted', isToday ? 'bg-role-soft text-role-text' : 'text-text'),
                )}
              >
                <span
                  className={cx(
                    'text-[0.65625rem] font-semibold tracking-[0.06em] uppercase',
                    on ? 'text-on-role/80' : !isToday && 'text-text-muted',
                  )}
                >
                  {weekday}
                </span>{' '}
                <b className="text-lg/none font-semibold tabular-nums lg:text-xl/none">{number}</b>
                <span className="sr-only">
                  {`, ${formatLongDay(middayOf(day))}${count === undefined ? '' : `, ${t('appointments', { count })}`}`}
                </span>
                <span
                  aria-hidden
                  className={cx(
                    'flex h-4 items-center text-[0.6875rem] font-medium tabular-nums',
                    on ? 'text-on-role/85' : !isToday && 'text-text-muted',
                  )}
                >
                  <i
                    className={cx(
                      'size-1.5 rounded-full lg:hidden',
                      count ? (on ? 'bg-on-role' : 'bg-role-strong') : 'bg-transparent',
                    )}
                  />
                  <span className="max-lg:hidden">{count ? t('appointments', { count }) : ''}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
