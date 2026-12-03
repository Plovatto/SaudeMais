import { useState, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { Swap } from '@components/ui';
import { segment } from '@components/ui/styles';
import { moveFocus } from '@lib/roving-index';
import { formatLongDay, formatTime, hourInSaoPaulo, middayOf } from '@lib/date';
import { DAY_PERIODS, dayPeriodOf, type DayPeriod } from '@lib/day-periods';
import { formatHour } from '@lib/time-of-day';
import type { Slot } from './availability';

const FEW_PLACES = 3;
const LONG_LIST = 12;

type PeriodId = DayPeriod['id'];

const hourOf = (slot: Slot) => String(hourInSaoPaulo(slot.startsAt)).padStart(2, '0');

interface SlotSwitchProps<T extends string> {
  label: string;
  options: readonly { id: T; label: string; count?: number }[];
  active: T | undefined;
  onChoose: (id: T) => void;
}

function SlotSwitch<T extends string>({ label, options, active, onChoose }: SlotSwitchProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx(segment.track, 'grid auto-cols-fr grid-flow-col gap-0.5')}
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === active}
          onClick={() => onChoose(option.id)}
          className={cx(
            'inline-flex h-8 min-w-0 items-center justify-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold tabular-nums transition-[background-color,color,box-shadow] duration-(--duration-fast) @max-[24rem]:px-1 @max-[13rem]:gap-1 @max-[13rem]:px-0.5',
            option.id === active ? cx(segment.thumb, segment.selected) : segment.idle,
          )}
        >
          {option.label}
          {option.count !== undefined && (
            <span
              className={cx(
                'inline-grid h-[18px] min-w-[18px] place-items-center rounded-full px-[5px] text-[0.6875rem] font-semibold tabular-nums @max-[11rem]:sr-only',
                option.id === active ? 'bg-surface text-role-text' : 'bg-surface-strong text-text-muted',
              )}
            >
              {option.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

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
  const periodSlots = active?.slots ?? [];
  const hours = periodSlots.length > LONG_LIST ? [...new Set(periodSlots.map(hourOf))] : [];
  const [chosenHour, setChosenHour] = useState<string | null>(null);
  const picked = periodSlots.find((slot) => slot.startsAt === value);
  const preferredHour = chosenHour ?? (picked && hourOf(picked));
  const activeHour = hours.find((hour) => hour === preferredHour) ?? hours[0];
  const shown = activeHour ? periodSlots.filter((slot) => hourOf(slot) === activeHour) : periodSlots;
  const hasChecked = shown.some((slot) => slot.startsAt === value);
  const firstFree = shown.find((slot) => slot.startsAt !== current)?.startsAt;

  return (
    <div className="@container flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <p className="text-text text-sm font-semibold">{formatLongDay(middayOf(date))}</p>
        <p className="text-text-muted text-[0.8125rem] tabular-nums">{t('free', { count: free })}</p>
      </div>
      {groups.length > 1 && (
        <SlotSwitch
          label={t('period')}
          options={groups.map((period) => ({
            id: period.id,
            label: period.label,
            count: period.slots.length,
          }))}
          active={active?.id}
          onChoose={setChosen}
        />
      )}
      {hours.length > 1 && (
        <SlotSwitch
          label={t('hour')}
          options={hours.map((id) => ({ id, label: t('hourLabel', { hour: formatHour(Number(id)) }) }))}
          active={activeHour}
          onChoose={setChosenHour}
        />
      )}
      <Swap state={`${active?.id}:${activeHour}`}>
        <div
          ref={focusRef}
          tabIndex={-1}
          role="radiogroup"
          aria-label={t('list')}
          aria-describedby={describedBy}
          onKeyDown={(event) => moveFocus(event, '[role="radio"]', 'horizontal', { check: true })}
          data-cascade
          className="grid grid-cols-3 gap-2 focus-visible:outline-none"
        >
          {shown.map((slot) => {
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
                  isCurrent &&
                    'border-border bg-surface-muted text-text-muted cursor-not-allowed line-through',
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
      </Swap>
    </div>
  );
}
