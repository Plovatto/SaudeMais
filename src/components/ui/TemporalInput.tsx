import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendar, LuChevronDown, LuClock } from 'react-icons/lu';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { assignRef } from '@lib/assign-ref';
import { cx } from '@lib/cx';
import { isCivilDate, todayInSaoPaulo } from '@lib/date';
import { Button } from './Button';
import { FieldControl } from './FieldControl';
import { MonthCalendar } from './MonthCalendar';
import { splitFieldProps, type FieldProps } from './field-props';
import { IconSlot } from './IconSlot';
import { controlInput, fieldIcon, floatingPanel } from './styles';
import { TimeColumns } from './TimeColumns';
import { useFloating } from './useFloating';
import type { InputProps } from './Input';
import type { TemporalType } from './temporal';

function writeValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

const splitValue = (type: TemporalType, value: string): [string, string] =>
  type === 'time' ? ['', value] : type === 'date' ? [value, ''] : [value.slice(0, 10), value.slice(11, 16)];

const joinValue = (type: TemporalType, date: string, time: string) =>
  type === 'time' ? time : type === 'date' ? date : date && `${date}T${time || '08:00'}`;

const asText = (value: InputProps['min']) => (value === undefined ? undefined : String(value));

interface TemporalInputProps extends Omit<InputProps, 'type'>, FieldProps {
  type: TemporalType;
  icon?: ReactNode;
}

export function TemporalInput({
  type,
  icon,
  end,
  ref,
  min,
  max,
  step,
  disabled,
  ...props
}: TemporalInputProps) {
  const [{ className, ...field }, inputProps] = splitFieldProps(props);
  const { t } = useTranslation();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const { open, setOpen, dismiss, rootRef, contentId, triggerProps, placement, presence } = useFloating();
  const inputRef = useRef<HTMLInputElement>(null);
  const initialRef = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState('');
  const [date, time] = splitValue(type, value);
  const minuteStep = step === undefined ? 5 : Math.max(1, Math.round(Number(step) / 60));

  const toggle = () => {
    setValue(inputRef.current?.value ?? '');
    setOpen((current) => !current);
  };

  const commit = (next: string, done: boolean) => {
    if (inputRef.current) writeValue(inputRef.current, next);
    setValue(next);
    if (done) dismiss('escape');
  };

  const pickDate = (next: string) => commit(joinValue(type, next, time), type === 'date');
  const pickTime = (next: string, done: boolean) => commit(joinValue(type, date, next), done);
  const label = t(type === 'time' ? 'picker.openTime' : 'picker.openDate');
  const today = todayInSaoPaulo();
  const lower = asText(min)?.slice(0, 10);
  const upper = asText(max)?.slice(0, 10);
  const within = (day: string) => (!lower || day >= lower) && (!upper || day <= upper);

  useEffect(() => {
    if (open) initialRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div ref={rootRef} className={cx('relative', className)}>
      <FieldControl
        {...field}
        end={
          desktop ? (
            <button
              ref={(node) => {
                assignRef(triggerProps.ref, node);
              }}
              type="button"
              aria-label={label}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? contentId : undefined}
              disabled={disabled}
              onClick={toggle}
              className="text-text-muted can-hover:text-text grid h-full min-h-[inherit] place-items-center px-2.5 transition-colors duration-(--duration-fast) disabled:pointer-events-none"
            >
              <LuChevronDown
                aria-hidden
                className={cx(
                  'size-4 transition-transform duration-(--duration-base) ease-out',
                  open && 'rotate-180',
                )}
              />
            </button>
          ) : (
            end
          )
        }
      >
        {(control) => (
          <>
            <IconSlot className={fieldIcon}>
              {icon ?? (type === 'time' ? <LuClock /> : <LuCalendar />)}
            </IconSlot>
            <input
              {...inputProps}
              {...control}
              ref={(node) => {
                inputRef.current = node;
                assignRef(ref, node);
              }}
              data-temporal
              type={type}
              min={min}
              max={max}
              step={step}
              disabled={disabled}
              className={cx(controlInput, 'tabular-nums')}
            />
          </>
        )}
      </FieldControl>
      {presence.mounted && desktop && (
        <div
          id={contentId}
          role="dialog"
          aria-label={field.label}
          inert={presence.leaving}
          style={placement.style}
          className={cx(floatingPanel(placement.align, placement.side, presence.leaving), 'w-max p-3')}
        >
          <div className="flex gap-3">
            {type !== 'time' && (
              <div className="flex w-[18.5rem] flex-col gap-2">
                <MonthCalendar
                  label={field.label}
                  isOpen={within}
                  from={lower}
                  to={upper}
                  selected={isCivilDate(date) ? date : ''}
                  onSelect={pickDate}
                  initialRef={initialRef}
                />
                {within(today) && (
                  <div className="border-border flex justify-end border-t pt-2">
                    <Button variant="ghost" size="sm" onClick={() => pickDate(today)}>
                      {t('picker.today')}
                    </Button>
                  </div>
                )}
              </div>
            )}
            {type !== 'date' && (
              <div className={cx(type === 'datetime-local' && 'border-border border-s ps-3')}>
                <TimeColumns
                  value={time}
                  step={minuteStep}
                  onPick={pickTime}
                  {...(type === 'time' && { initialRef })}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
