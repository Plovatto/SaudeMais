import type { ReactNode } from 'react';
import { LuCircleAlert } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { revealDown } from './Collapse';
import { Reveal } from './Reveal';
import type { FieldProps } from './field-props';
import { IconSlot } from './IconSlot';
import { controlBox } from './styles';
import { useField, type FieldControlAttributes } from './useField';

interface FieldControlProps extends FieldProps {
  id?: string | undefined;
  icon?: ReactNode;
  end?: ReactNode;
  boxClassName?: string | undefined;
  className?: string | undefined;
  children: (control: FieldControlAttributes) => ReactNode;
}

export function FieldError({ id, children }: { id?: string | undefined; children: ReactNode }) {
  return (
    <Reveal value={children} className="[--reveal-gap:--spacing(1.5)]">
      {(message) => (
        <p
          id={id}
          className={cx(
            revealDown,
            'text-danger-text flex items-center gap-1.5 text-[0.8125rem] font-medium',
          )}
        >
          <LuCircleAlert aria-hidden className="shrink-0" />
          {message}
        </p>
      )}
    </Reveal>
  );
}

export function FieldControl({
  id,
  label,
  labelHidden,
  labelNote,
  hint,
  hintAction,
  error,
  invalid: flagged,
  'aria-describedby': describedBy,
  icon,
  end,
  boxClassName,
  className,
  children,
}: FieldControlProps) {
  const { control, hintId, errorId, invalid } = useField(id, { hint, error, invalid: flagged, describedBy });
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label
        id={`${control.id}-label`}
        htmlFor={control.id}
        className={cx('text-text text-[0.8125rem] font-semibold', labelHidden && 'sr-only')}
      >
        {label}
        {labelNote && <span className="text-text-muted ms-1.5 text-xs font-medium">{labelNote}</span>}
      </label>
      <div className={cx(controlBox(invalid), end !== undefined && 'pe-0', boxClassName)}>
        {icon && <IconSlot className="text-text-muted text-xl">{icon}</IconSlot>}
        {children(control)}
        {end}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
      {(hint || hintAction) && (
        <div className="flex items-start justify-between gap-3">
          {hint && (
            <p id={hintId} className="text-text-muted text-[0.78125rem]">
              {hint}
            </p>
          )}
          {hintAction && <div className="ms-auto -me-2 -mt-1 shrink-0">{hintAction}</div>}
        </div>
      )}
    </div>
  );
}
