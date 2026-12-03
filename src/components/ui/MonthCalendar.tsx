import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
  type RefObject,
} from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { WEEKDAY_SHORT_NAMES, WEEKDAYS } from '@constants/weekdays';
import { cx } from '@lib/cx';
import { addDays, formatLongDay, formatMonth, middayOf, todayInSaoPaulo, weekdayOf } from '@lib/date';
import { IconButton } from './IconButton';
import { Spinner } from './Spinner';

const monthOf = (date: string) => date.slice(0, 7);

const slides = { next: 'motion-safe:animate-month-next', prev: 'motion-safe:animate-month-prev' } as const;

const KEY_DAYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function shiftMonth(month: string, step: number): string {
  const [year = 0, index = 1] = month.split('-').map(Number);
  const value = new Date(Date.UTC(year, index - 1 + step, 1));
  return value.toISOString().slice(0, 7);
}

function cellsOf(month: string): string[] {
  const first = `${month}-01`;
  const start = addDays(first, -weekdayOf(first));
  const cells = Array.from({ length: 42 }, (_, index) => addDays(start, index));
  return monthOf(cells[35] ?? '') === month ? cells : cells.slice(0, 35);
}

export interface MonthCalendarProps {
  label: string;
  isOpen: (date: string) => boolean;
  selected: string;
  onSelect: (date: string) => void;
  from?: string | undefined;
  to?: string | undefined;
  marked?: boolean;
  closedNote?: string | undefined;
  loading?: boolean;
  loadingLabel?: string | undefined;
  focusRef?: Ref<HTMLDivElement>;
  initialRef?: RefObject<HTMLButtonElement | null>;
  describedBy?: string | undefined;
  onShowMonth?: (lastDay: string) => void;
  today?: string | undefined;
}

export function MonthCalendar({
  label,
  isOpen,
  selected,
  onSelect,
  from,
  to,
  marked = false,
  closedNote = '',
  loading = false,
  loadingLabel,
  focusRef,
  initialRef,
  describedBy,
  onShowMonth,
  today = todayInSaoPaulo(),
}: MonthCalendarProps) {
  const { t } = useTranslation();
  const first = from ? monthOf(from) : '';
  const last = to ? monthOf(to) : '';
  const [shown, setShown] = useState(monthOf(selected || from || today));
  const [followed, setFollowed] = useState(selected);
  const [direction, setDirection] = useState<keyof typeof slides | null>(null);
  const [focusDate, setFocusDate] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  if (selected !== followed) {
    setFollowed(selected);
    if (selected) setShown(monthOf(selected));
  }
  const month = first && shown < first ? first : last && shown > last ? last : shown;
  const go = (step: number) => {
    setDirection(step > 0 ? 'next' : 'prev');
    setShown(shiftMonth(month, step));
  };
  const lastDay = addDays(`${shiftMonth(month, 1)}-01`, -1);
  const showMonth = useEffectEvent((day: string) => onShowMonth?.(day));
  useEffect(() => showMonth(lastDay), [lastDay]);
  const cells = cellsOf(month);
  const bookable = (date: string) => monthOf(date) === month && isOpen(date);
  const target = [selected, today].find((date) => date && bookable(date)) ?? cells.find(bookable);

  useEffect(() => {
    if (focusDate) grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDate}"]`)?.focus();
  }, [focusDate, month]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const delta = KEY_DAYS[event.key];
    const current = (document.activeElement as HTMLElement | null)?.dataset['date'];
    if (delta === undefined || !current) return;
    event.preventDefault();
    const next = addDays(current, delta);
    if (monthOf(next) !== month) go(next > current ? 1 : -1);
    setFocusDate(next);
  };

  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      className="flex flex-col gap-3 focus-visible:outline-none"
    >
      <div className="flex items-center gap-2">
        <p aria-live="polite" className="text-text flex-1 text-sm font-semibold">
          {formatMonth(middayOf(`${month}-01`))}
        </p>
        <span role="status" className="text-text-muted inline-flex">
          {loading && (
            <>
              <Spinner />
              <span className="sr-only">{loadingLabel}</span>
            </>
          )}
        </span>
        <IconButton
          label={t('picker.previousMonth')}
          icon={<LuChevronLeft />}
          disabled={Boolean(first) && month <= first}
          onClick={() => go(-1)}
          className="border-border-strong bg-surface shadow-button size-9 border lg:size-8"
        />
        <IconButton
          label={t('picker.nextMonth')}
          icon={<LuChevronRight />}
          disabled={Boolean(last) && month >= last}
          onClick={() => go(1)}
          className="border-border-strong bg-surface shadow-button size-9 border lg:size-8"
        />
      </div>
      <div className="-mb-2.5 grid grid-cols-7 gap-0.5 text-center">
        {WEEKDAYS.map((weekday, index) => (
          <abbr
            key={WEEKDAY_SHORT_NAMES[index]}
            title={WEEKDAY_SHORT_NAMES[index]}
            className="text-text-muted pt-1 pb-1.5 text-[0.6875rem] font-semibold no-underline"
          >
            {weekday[0]}
          </abbr>
        ))}
      </div>
      <div
        ref={grid}
        key={month}
        aria-busy={loading || undefined}
        onKeyDown={onKeyDown}
        className={cx('grid grid-cols-7 gap-0.5 text-center', direction && slides[direction])}
      >
        {cells.map((date) => {
          const outside = monthOf(date) !== month;
          const open = bookable(date);
          const isSelected = date === selected;
          return (
            <button
              key={date}
              ref={date === target ? initialRef : undefined}
              type="button"
              data-date={outside ? undefined : date}
              tabIndex={date === target ? 0 : -1}
              disabled={!open}
              aria-pressed={open ? isSelected : undefined}
              aria-current={date === today ? 'date' : undefined}
              aria-label={`${formatLongDay(middayOf(date))}${open ? '' : closedNote}`}
              onClick={() => onSelect(date)}
              className={cx(
                'rounded-field relative h-10 text-[0.8125rem] font-medium tabular-nums transition-[background-color,color,scale] duration-(--duration-fast) lg:h-9',
                outside && 'opacity-60',
                open && !isSelected && 'can-hover:bg-surface-strong',
                open &&
                  !isSelected &&
                  marked &&
                  'after:bg-role-strong after:absolute after:bottom-[5px] after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full',
                isSelected && 'bg-role-strong text-on-role motion-safe:animate-pop font-bold',
                !open && 'text-text-muted cursor-not-allowed opacity-45',
                date === today &&
                  !isSelected &&
                  'text-role-text font-bold shadow-[inset_0_0_0_1.5px_var(--role-strong)]',
              )}
            >
              {Number(date.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
