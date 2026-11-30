import { useId, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import { LuCheck } from 'react-icons/lu';
import { scrollFadeClass, useScrollFade } from '@hooks/useScrollFade';
import { cx } from '@lib/cx';
import { revealInRow } from '@lib/scroll-row';
import { FieldError } from './FieldControl';
import { IconSlot } from './IconSlot';
import { overline, pill, segment } from './styles';

type ChipVariant = 'chip' | 'segment';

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
  describedBy?: string | undefined;
  inputRef?: Ref<HTMLInputElement> | undefined;
  variant?: ChipVariant;
  onChange: () => void;
}

function Chip<T extends string>({
  type,
  name,
  option,
  checked,
  invalid = false,
  describedBy,
  inputRef,
  variant = 'chip',
  onChange,
}: ChipProps<T>) {
  const segmented = variant === 'segment';
  return (
    <label
      className={cx(
        segmented
          ? cx(
              segment.item,
              'shrink-0 px-3.5 max-sm:flex-auto',
              checked
                ? cx(
                    segment.thumb,
                    'text-text forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]',
                  )
                : segment.idle,
            )
          : cx(
              pill.base,
              'has-[:focus-visible]:outline-focus relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
              checked ? pill.selected : pill.idle,
              invalid && !checked && 'border-danger',
            ),
      )}
    >
      <input
        ref={inputRef}
        type={type}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        name={name}
        value={option.value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {checked && !segmented && (
        <IconSlot>
          <LuCheck />
        </IconSlot>
      )}
      {option.label}
    </label>
  );
}

const scrollRow =
  '-mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden';

const segmentRow = 'overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

function ChipGroup({
  legend,
  error,
  scroll = false,
  selected,
  variant = 'chip',
  hideLegend = false,
  children,
}: {
  legend: string;
  error?: string | undefined;
  scroll?: boolean;
  selected?: string | undefined;
  variant?: ChipVariant;
  hideLegend?: boolean;
  children: (name: string, errorId: string | undefined) => ReactNode;
}) {
  const name = useId();
  const errorId = `${name}-error`;
  const rowRef = useRef<HTMLDivElement>(null);
  const fade = useScrollFade(rowRef, scroll);
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!scroll || !row) return;
    revealInRow(row, row.querySelector('input:checked')?.closest('label'));
  }, [scroll, selected]);
  return (
    <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={error ? errorId : undefined}>
      <legend
        className={cx(
          hideLegend ? 'sr-only' : 'mb-2',
          variant === 'segment' ? overline : 'text-text text-sm font-semibold',
        )}
      >
        {legend}
      </legend>
      <div
        ref={rowRef}
        data-fade={fade}
        className={cx(
          'flex',
          variant === 'segment'
            ? cx(segment.track, segmentRow, 'w-full gap-0.5 sm:w-fit sm:max-w-full')
            : cx('gap-2', scroll ? scrollRow : 'flex-wrap'),
          scroll && scrollFadeClass,
        )}
      >
        {children(name, error ? errorId : undefined)}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}

export interface RadioChipsProps<T extends string> {
  legend: string;
  options: readonly ChipOption<T>[];
  value: T | undefined;
  onValueChange: (value: T) => void;
  scroll?: boolean;
  variant?: ChipVariant;
  hideLegend?: boolean;
}

export function RadioChips<T extends string>({
  legend,
  options,
  value,
  onValueChange,
  scroll = false,
  variant = 'chip',
  hideLegend = false,
}: RadioChipsProps<T>) {
  return (
    <ChipGroup legend={legend} scroll={scroll} selected={value} variant={variant} hideLegend={hideLegend}>
      {(name) =>
        options.map((option) => (
          <Chip
            key={option.value}
            type="radio"
            name={name}
            option={option}
            checked={option.value === value}
            variant={variant}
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
  ref?: Ref<HTMLInputElement>;
}

export function CheckChips<T extends string>({
  legend,
  options,
  values,
  onValuesChange,
  error,
  ref,
}: CheckChipsProps<T>) {
  const toggle = (value: T) =>
    onValuesChange(
      options
        .map((option) => option.value)
        .filter((item) => (item === value ? !values.includes(item) : values.includes(item))),
    );
  return (
    <ChipGroup legend={legend} error={error}>
      {(name, errorId) =>
        options.map((option, index) => (
          <Chip
            key={option.value}
            type="checkbox"
            name={name}
            option={option}
            checked={values.includes(option.value)}
            invalid={error !== undefined}
            describedBy={errorId}
            inputRef={index === 0 ? ref : undefined}
            onChange={() => toggle(option.value)}
          />
        ))
      }
    </ChipGroup>
  );
}
