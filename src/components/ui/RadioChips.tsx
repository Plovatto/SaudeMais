import { useId, type ReactNode } from 'react';
import { LuCheck } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { FieldError } from './FieldControl';
import { IconSlot } from './IconSlot';
import { pill } from './styles';

interface ChipOption<T extends string> {
  value: T;
  label: string;
}

interface ChipProps<T extends string> {
  type: 'radio' | 'checkbox';
  name: string;
  option: ChipOption<T>;
  checked: boolean;
  invalid?: boolean;
  onChange: () => void;
}

function Chip<T extends string>({ type, name, option, checked, invalid = false, onChange }: ChipProps<T>) {
  return (
    <label
      className={cx(
        pill.base,
        'has-[:focus-visible]:outline-focus inline-flex cursor-pointer items-center gap-1.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
        checked ? pill.selected : pill.idle,
        invalid && !checked && 'border-danger',
      )}
    >
      <input
        type={type}
        name={name}
        value={option.value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {checked && (
        <IconSlot>
          <LuCheck />
        </IconSlot>
      )}
      {option.label}
    </label>
  );
}

function ChipGroup({
  legend,
  error,
  children,
}: {
  legend: string;
  error?: string | undefined;
  children: (name: string) => ReactNode;
}) {
  const name = useId();
  const errorId = `${name}-error`;
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? errorId : undefined}>
      <legend className="text-text mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children(name)}</div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  );
}

export interface RadioChipsProps<T extends string> {
  legend: string;
  options: readonly ChipOption<T>[];
  value: T | undefined;
  onValueChange: (value: T) => void;
}

export function RadioChips<T extends string>({ legend, options, value, onValueChange }: RadioChipsProps<T>) {
  return (
    <ChipGroup legend={legend}>
      {(name) =>
        options.map((option) => (
          <Chip
            key={option.value}
            type="radio"
            name={name}
            option={option}
            checked={option.value === value}
            onChange={() => onValueChange(option.value)}
          />
        ))
      }
    </ChipGroup>
  );
}

export interface CheckChipsProps<T extends string> {
  legend: string;
  options: readonly ChipOption<T>[];
  values: readonly T[];
  onValuesChange: (values: T[]) => void;
  error?: string | undefined;
}

export function CheckChips<T extends string>({
  legend,
  options,
  values,
  onValuesChange,
  error,
}: CheckChipsProps<T>) {
  const toggle = (value: T) =>
    onValuesChange(
      options
        .map((option) => option.value)
        .filter((item) => (item === value ? !values.includes(item) : values.includes(item))),
    );
  return (
    <ChipGroup legend={legend} error={error}>
      {(name) =>
        options.map((option) => (
          <Chip
            key={option.value}
            type="checkbox"
            name={name}
            option={option}
            checked={values.includes(option.value)}
            invalid={error !== undefined}
            onChange={() => toggle(option.value)}
          />
        ))
      }
    </ChipGroup>
  );
}
