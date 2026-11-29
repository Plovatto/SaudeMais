import { useId, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { LuChevronDown } from 'react-icons/lu';
import { Collapse, IconButton, Input, Switch } from '@components/ui';
import { WEEKDAYS } from '@constants/weekdays';
import { cx } from '@lib/cx';
import { weekdayName } from '@lib/date';
import { i18n } from '@lib/i18n';
import { formatTimeInput } from '@lib/time-of-day';
import type { UnitValues } from './settings-schemas';

export interface HoursEditorProps {
  control: Control<UnitValues>;
  register: UseFormRegister<UnitValues>;
  errors: FieldErrors<UnitValues>;
}

const TIME_FIELDS = [
  { key: 'start', label: 'opens', placeholder: '08:00' },
  { key: 'end', label: 'closes', placeholder: '18:00' },
] as const;

function summaryOf(day: UnitValues['hours'][number] | undefined) {
  if (!day?.open) return i18n.t('adminSettings:hours.closed');
  if (day.start === '' || day.end === '') return i18n.t('adminSettings:hours.toDefine');
  return `${day.start} – ${day.end}`;
}

export function HoursEditor({ control, register, errors }: HoursEditorProps) {
  const { t } = useTranslation('adminSettings');
  const hours = useWatch({ control, name: 'hours' });
  const baseId = useId();
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const invalidDays = WEEKDAYS.flatMap((_weekday, index) => (errors.hours?.[index] ? [index] : []));
  const invalidKey = invalidDays.join('|');
  const [seenInvalid, setSeenInvalid] = useState(invalidKey);
  if (seenInvalid !== invalidKey) {
    setSeenInvalid(invalidKey);
    if (invalidDays.length > 0) setExpanded((current) => new Set([...current, ...invalidDays]));
  }
  const setDay = (index: number, open: boolean) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (open) next.add(index);
      else next.delete(index);
      return next;
    });

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-text mb-1 text-[0.9375rem] font-semibold">{t('hours.legend')}</legend>
      <ul className="border-border divide-border rounded-tile divide-y border">
        {WEEKDAYS.map((weekday, index) => {
          const day = hours[index];
          const open = day?.open ?? false;
          const dayErrors = errors.hours?.[index];
          const isOpen = open && expanded.has(index);
          const bodyId = `${baseId}-${index}`;
          return (
            <li key={weekday}>
              <div className="flex items-center gap-3 py-2 ps-3.5 pe-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!open}
                  onClick={() => setDay(index, !isOpen)}
                  className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-start enabled:cursor-pointer"
                >
                  <span className={cx('text-sm font-semibold', open ? 'text-text' : 'text-text-secondary')}>
                    {weekday}
                  </span>
                  <span className="text-text-muted text-xs tabular-nums">{summaryOf(day)}</span>
                </button>
                <Controller
                  control={control}
                  name={`hours.${index}.open`}
                  render={({ field }) => (
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => {
                        field.onChange(checked);
                        setDay(index, checked);
                      }}
                      label={weekday}
                      labelHidden
                    />
                  )}
                />
                {open ? (
                  <IconButton
                    label={t('hours.dayHours', { day: weekdayName(index, { inline: true }) })}
                    icon={
                      <LuChevronDown
                        className={cx(
                          'motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-in-out',
                          isOpen && 'rotate-180',
                        )}
                      />
                    }
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? bodyId : undefined}
                    onClick={() => setDay(index, !isOpen)}
                    className="aria-expanded:bg-transparent"
                  />
                ) : (
                  <span aria-hidden className="size-11 shrink-0 lg:size-10" />
                )}
              </div>
              <Collapse open={isOpen} id={bodyId} className="grid grid-cols-2 gap-3 px-3.5 pb-3.5">
                {TIME_FIELDS.map(({ key, label, placeholder }) => {
                  const field = register(`hours.${index}.${key}`);
                  const text = t(`hours.${label}`);
                  return (
                    <Input
                      key={key}
                      {...field}
                      label={text}
                      aria-label={t('hours.field', { label: text, day: weekday })}
                      placeholder={placeholder}
                      inputMode="numeric"
                      maxLength={5}
                      error={dayErrors?.[key]?.message}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        event.target.value = formatTimeInput(event.target.value);
                        void field.onChange(event);
                      }}
                    />
                  );
                })}
              </Collapse>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
