import { useId } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuClock } from 'react-icons/lu';
import { FormDropdown } from '@components/forms/FormFields';
import { CloseButton, Dropdown, FieldError, IconSlot } from '@components/ui';
import { fromMinutes } from '@lib/time-of-day';
import { rangePath, type ScheduleValues } from './schedule-schema';
import { timeOption, type TimeOptions } from './time-options';

interface RangeRowProps {
  form: UseFormReturn<ScheduleValues>;
  weekday: number;
  index: number;
  dayName: string;
  options: { start: TimeOptions; end: TimeOptions };
  error: string | undefined;
  onRemove: () => void;
  snapshot?: { startMin: number; endMin: number } | undefined;
}

const noop = () => undefined;

export function RangeRow({
  form,
  weekday,
  index,
  dayName,
  options,
  error,
  onRemove,
  snapshot,
}: RangeRowProps) {
  const { t } = useTranslation('doctorSchedule');
  const errorId = useId();
  const path = rangePath(weekday, index);
  const live = useWatch({ control: form.control, name: path });
  const { startMin, endMin } = snapshot ?? live;
  const time = (key: 'startMin' | 'endMin', { values, options }: TimeOptions, current: number) => {
    const shared = {
      label: t(key === 'startMin' ? 'range.start' : 'range.end', { day: dayName, number: index + 1 }),
      labelHidden: true,
      compact: true,
      placeholder: '',
      invalid: Boolean(error),
      'aria-describedby': error ? errorId : undefined,
      className: 'tabular-nums',
      options: values.has(current) ? options : [timeOption(current), ...options],
    };
    return snapshot ? (
      <Dropdown {...shared} value={String(current)} onChange={noop} disabled />
    ) : (
      <FormDropdown {...shared} control={form.control} name={`${path}.${key}`} numeric />
    );
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="rounded-tile border-border bg-surface-muted flex items-center gap-2 border py-2 ps-2.5 pe-1.5 lg:gap-2.5 lg:py-2.5 lg:ps-3 lg:pe-2.5">
        <IconSlot className="text-text-muted text-lg max-[23.75rem]:hidden">
          <LuClock />
        </IconSlot>
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 lg:max-w-80">
          {time('startMin', options.start, startMin)}
          <span aria-hidden className="text-text-muted text-[0.8125rem]">
            {t('range.to')}
          </span>
          {time('endMin', options.end, endMin)}
        </div>
        <CloseButton
          data-remove-range
          label={t('range.remove', { start: fromMinutes(startMin), end: fromMinutes(endMin) })}
          onClick={onRemove}
          className="text-danger-text can-hover:bg-danger-soft can-hover:text-danger-text ms-auto"
        />
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
