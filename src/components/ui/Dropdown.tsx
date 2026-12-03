import { Fragment, useEffect, useId, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import { LuCheck, LuChevronDown } from 'react-icons/lu';
import { DESKTOP_QUERY, useMediaQuery } from '@hooks/useMediaQuery';
import { assignRef } from '@lib/assign-ref';
import { cx } from '@lib/cx';
import { moveFocus } from '@lib/roving-index';
import { Dialog } from './Dialog';
import type { FieldProps } from './field-props';
import { FieldControl } from './FieldControl';
import { IconSlot } from './IconSlot';
import { fieldIcon, floatingPanel, inlinePill } from './styles';
import { useFloating } from './useFloating';

export interface DropdownOption {
  value: string;
  label: string;
  hint?: string | undefined;
  group?: string | undefined;
}

export interface DropdownProps extends FieldProps {
  options: readonly DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: (() => void) | undefined;
  placeholder: string;
  icon?: ReactNode;
  prefix?: string | undefined;
  disabled?: boolean | undefined;
  autoFocus?: boolean | undefined;
  compact?: boolean | undefined;
  inline?: boolean | undefined;
  active?: boolean | undefined;
  className?: string | undefined;
  ref?: Ref<HTMLButtonElement>;
}

function groupOptions(options: readonly DropdownOption[]) {
  const sections: {
    key: string;
    group: string | undefined;
    options: { option: DropdownOption; index: number }[];
  }[] = [];
  options.forEach((option, index) => {
    const last = sections.at(-1);
    if (last && last.group === option.group) last.options.push({ option, index });
    else sections.push({ key: option.value, group: option.group, options: [{ option, index }] });
  });
  return sections;
}

function OptionList({
  id,
  label,
  options,
  value,
  onPick,
  initialRef,
}: {
  id: string;
  label: string;
  options: readonly DropdownOption[];
  value: string;
  onPick: (value: string) => void;
  initialRef: RefObject<HTMLButtonElement | null>;
}) {
  const hasSelected = options.some((option) => option.value === value);
  const sections = groupOptions(options);
  useEffect(() => {
    initialRef.current?.focus();
  }, [initialRef]);
  return (
    <div
      id={id}
      role="listbox"
      aria-label={label}
      onKeyDown={(event) => moveFocus(event, '[role="option"]', 'vertical')}
      className="flex flex-col gap-0.5"
    >
      {sections.map((section, sectionIndex) => {
        const items = section.options.map(({ option, index }) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              ref={selected || (!hasSelected && index === 0) ? initialRef : undefined}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => onPick(option.value)}
              className={cx(
                'rounded-field flex min-h-11 w-full items-center gap-3 px-3 py-2.5 text-start transition-colors duration-(--duration-fast) max-lg:py-3.5',
                selected ? 'bg-role-soft' : 'can-hover:bg-surface-muted',
              )}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={cx('text-sm font-semibold', selected ? 'text-role-text' : 'text-text')}>
                  {option.label}
                </span>
                {option.hint && <span className="text-text-muted text-xs">{option.hint}</span>}
              </span>
              <span
                aria-hidden
                className={cx(
                  'grid size-[22px] shrink-0 place-items-center rounded-full transition-[opacity,scale] duration-(--duration-fast)',
                  selected ? 'bg-role-strong text-on-role scale-100 opacity-100' : 'scale-75 opacity-0',
                )}
              >
                <LuCheck className="size-3.5" />
              </span>
            </button>
          );
        });
        if (section.group === undefined) return <Fragment key={section.key}>{items}</Fragment>;
        const headingId = `${id}-group-${sectionIndex}`;
        return (
          <div key={section.key} role="group" aria-labelledby={headingId} className="flex flex-col gap-0.5">
            <p id={headingId} className="text-text-muted px-3 pt-2 pb-1 text-xs font-semibold">
              {section.group}
            </p>
            {items}
          </div>
        );
      })}
    </div>
  );
}

export function Dropdown({
  options,
  value,
  onChange,
  onBlur,
  placeholder,
  icon,
  prefix,
  disabled,
  autoFocus,
  compact = false,
  inline = false,
  active = Boolean(value),
  className,
  ref,
  ...field
}: DropdownProps) {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const { open, setOpen, dismiss, rootRef, contentId, triggerProps, placement, presence } = useFloating(
    compact || inline ? 'end' : 'start',
  );
  const listId = useId();
  const initialRef = useRef<HTMLButtonElement>(null);
  const chosen = options.find((option) => option.value === value);
  const pick = (next: string) => {
    onChange(next);
    dismiss('escape');
  };
  const list = (
    <OptionList
      id={listId}
      label={field.label}
      options={options}
      value={value}
      onPick={pick}
      initialRef={initialRef}
    />
  );

  return (
    <div ref={rootRef} className={cx('relative', className)}>
      <FieldControl
        {...field}
        boxClassName={cx(
          'has-[button:focus-visible]:border-role-strong has-[button:focus-visible]:outline-focus has-[button:disabled]:bg-surface-muted p-0 has-[button:disabled]:cursor-not-allowed has-[button:disabled]:opacity-60 has-[button:disabled]:shadow-none has-[button:focus-visible]:shadow-[0_0_0_3px_var(--role-soft-strong)] has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2',
          compact && 'min-h-10 lg:min-h-8',
          inline && 'min-h-0 rounded-full border-0 bg-transparent px-0 shadow-none lg:min-h-0',
        )}
      >
        {(control) => (
          <button
            {...control}
            ref={(node) => {
              triggerProps.ref.current = node;
              assignRef(ref, node);
            }}
            type="button"
            disabled={disabled}
            autoFocus={autoFocus}
            aria-labelledby={`${control.id}-label ${control.id}-value`}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? (desktop ? contentId : listId) : undefined}
            onClick={() => setOpen((current) => !current)}
            onBlur={onBlur}
            className={cx(
              'flex min-h-[inherit] w-full min-w-0 items-center gap-2.5 text-start focus-visible:outline-none disabled:cursor-not-allowed',
              compact ? 'px-2.5' : 'px-3',
              inline && inlinePill(active),
            )}
          >
            {icon && <IconSlot className={fieldIcon}>{icon}</IconSlot>}
            <span
              id={`${control.id}-value`}
              className={cx(
                'min-w-0 flex-1 truncate text-[0.9375rem] font-semibold lg:text-sm',
                !chosen && 'text-text-muted font-normal',
                inline && 'flex-none text-sm text-current max-sm:flex-1',
              )}
            >
              {prefix && (
                <span className={cx('font-medium', inline ? 'opacity-75' : 'text-text-muted')}>
                  {prefix}{' '}
                </span>
              )}
              {chosen?.label ?? placeholder}
            </span>
            <LuChevronDown
              aria-hidden
              className={cx(
                'shrink-0 transition-transform duration-(--duration-base) ease-in-out',
                inline ? 'opacity-70' : 'text-text-muted',
                compact || inline ? 'size-3.5' : 'size-4',
                open && 'rotate-180',
              )}
            />
          </button>
        )}
      </FieldControl>
      {presence.mounted && desktop && (
        <div
          id={contentId}
          inert={presence.leaving}
          style={placement.style}
          className={cx(
            floatingPanel(placement.align, placement.side, presence.leaving),
            'max-h-[min(20rem,var(--floating-room,20rem))] w-full min-w-48 p-1.5',
            inline && 'w-max min-w-56',
          )}
        >
          {list}
        </div>
      )}
      {!desktop && (
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title={field.label}
          placement="sheet"
          picker
          bare
          initialFocus={initialRef}
        >
          <div className="flex flex-col gap-1 px-3 pt-3 pb-4">
            <p aria-hidden className="text-text px-3 pt-1 pb-2.5 text-[1.0625rem] font-bold">
              {field.label}
            </p>
            {open && list}
          </div>
        </Dialog>
      )}
    </div>
  );
}
