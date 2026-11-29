import { useId } from 'react';
import { cx } from '@lib/cx';
import { SlidingIndicator } from './SlidingIndicator';
import { segment } from './styles';

export interface SegmentedProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onValueChange: (value: T) => void;
  className?: string;
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onValueChange,
  className,
}: SegmentedProps<T>) {
  const name = useId();
  const selected = options.findIndex((option) => option.value === value);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(segment.track, 'relative flex min-w-0 gap-0.5 overflow-hidden', className)}
    >
      <SlidingIndicator
        index={selected}
        count={options.length}
        gap={2}
        inset={3}
        className={cx(segment.thumb, 'forced-color-adjust-none forced-colors:bg-[Highlight]')}
      />
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            className={cx(
              segment.item,
              'min-w-0 flex-1 px-2 sm:px-3',
              checked
                ? 'text-text forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none'
                : segment.idle,
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onValueChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
