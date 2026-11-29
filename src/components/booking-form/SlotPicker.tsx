import { useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { softTones } from '@components/ui/styles';
import { moveFocus } from '@lib/roving-index';
import { formatLongDay, formatTime, middayOf } from '@lib/date';
import { DAY_PERIODS, dayPeriodOf, type DayPeriod } from '@lib/day-periods';
import type { Slot } from './availability';

const FEW_PLACES = 3;

type PeriodId = DayPeriod['id'];

export interface SlotPickerProps {
  date: string;
  slots: readonly Slot[];
  value: string;
  onPick: (startsAt: string) => void;
  current?: string | undefined;
  focusRef?: Ref<HTMLDivElement>;
  describedBy?: string | undefined;
}

export function SlotPicker({ date, slots, value, onPick, current, focusRef, describedBy }: SlotPickerProps) {
  const { t } = useTranslation('booking', { keyPrefix: 'slots' });
  const placesLeft = (slot: Slot) =>
    'remaining' in slot && slot.remaining <= FEW_PLACES ? t('places', { count: slot.remaining }) : null;
  const groups = DAY_PERIODS.map((period) => ({
    ...period,
    slots: slots.filter((slot) => dayPeriodOf(slot.startsAt).id === period.id),
  })).filter((period) => period.slots.length > 0);
  const [chosen, setChosen] = useState<PeriodId | null>(null);
  const preferred = chosen ?? (value ? dayPeriodOf(value).id : groups[0]?.id);
  const active = groups.find((period) => period.id === preferred) ?? groups[0];
  const free = slots.filter((slot) => slot.startsAt !== current).length;
  const hasChecked = active?.slots.some((slot) => slot.startsAt === value) ?? false;
  const firstFree = active?.slots.find((slot) => slot.startsAt !== current)?.startsAt;

  return (
    <div className="@container flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <p className="text-text text-sm font-semibold">{formatLongDay(middayOf(date))}</p>
        <p className="text-text-muted text-[0.8125rem] tabular-nums">{t('free', { count: free })}</p>
      </div>
      {groups.length > 1 && (
        <div
          role="group"
          aria-label={t('period')}
          className="bg-surface-strong rounded-field grid auto-cols-fr grid-flow-col gap-0.5 p-[3px]"
        >
          {groups.map((period) => (
            <button
              key={period.id}
              type="button"
              aria-pressed={period.id === active?.id}
              onClick={() => setChosen(period.id)}
              className={cx(
                'inline-flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-[8px] px-3 text-[0.8125rem] font-semibold transition-[background-color,color,box-shadow] duration-(--duration-fast) @max-[13rem]:gap-1 @max-[13rem]:px-0.5',
                period.id === active?.id
                  ? 'bg-surface text-text shadow-[0_1px_2px_rgb(16_42_41/0.08),0_0_0_1px_var(--border)]'
                  : 'text-text-secondary can-hover:text-text',
              )}
            >
              {period.label}
              <span
                className={cx(
                  'inline-grid h-[18px] min-w-[18px] place-items-center rounded-full px-[5px] text-[0.6875rem] font-semibold tabular-nums @max-[11rem]:sr-only',
                  period.id === active?.id ? softTones.info : 'bg-surface text-text-muted',
                )}
              >
                {period.slots.length}
              </span>
            </button>
          ))}
        </div>
      )}
      <div
        key={active?.id}
        ref={focusRef}
        tabIndex={-1}
        role="radiogroup"
        aria-label={t('list')}
        aria-describedby={describedBy}
        onKeyDown={(event) => moveFocus(event, '[role="radio"]', 'horizontal', { check: true })}
        className="motion-safe:animate-fade grid grid-cols-3 gap-2 focus-visible:outline-none"
      >
        {active?.slots.map((slot) => {
          const selected = slot.startsAt === value;
          const isCurrent = slot.startsAt === current;
          const places = placesLeft(slot);
          return (
            <button
              key={slot.startsAt}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected || (!hasChecked && slot.startsAt === firstFree) ? 0 : -1}
              disabled={isCurrent}
              onClick={() => onPick(slot.startsAt)}
              className={cx(
                'rounded-field pressable:scale-95 h-11 border px-1 text-[0.9375rem] font-semibold tabular-nums transition-[background-color,border-color,color,scale] duration-(--duration-fast)',
                selected
                  ? 'border-role-strong bg-role-strong text-on-role'
                  : 'border-border-strong bg-surface text-text can-hover:border-role-strong can-hover:text-role-text',
                isCurrent && 'border-border bg-surface-muted text-text-muted cursor-not-allowed line-through',
              )}
            >
              {formatTime(slot.startsAt)}
              {(isCurrent || places) && (
                <span className="sr-only">, {isCurrent ? t('current') : places}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
