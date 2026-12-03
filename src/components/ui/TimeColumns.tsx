import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { moveFocus } from '@lib/roving-index';

const pad = (value: number) => String(value).padStart(2, '0');

const HOURS = Array.from({ length: 24 }, (_, hour) => pad(hour));

const minutesFor = (step: number, current: string) => {
  const list = Array.from({ length: Math.ceil(60 / step) }, (_, index) => pad(index * step));
  return current && !list.includes(current) ? [...list, current].sort() : list;
};

function center(list: HTMLElement | null, option: Element | null | undefined, behavior: ScrollBehavior) {
  if (!list || !(option instanceof HTMLElement)) return;
  list.scrollTo({ top: option.offsetTop - (list.clientHeight - option.offsetHeight) / 2, behavior });
}

interface ColumnProps {
  label: string;
  options: readonly string[];
  value: string;
  onPick: (value: string) => void;
  initialRef?: RefObject<HTMLButtonElement | null> | undefined;
}

function Column({ label, options, value, onPick, initialRef }: ColumnProps) {
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    center(list.current, list.current?.querySelector('[aria-selected="true"]'), 'instant');
  }, []);
  return (
    <div className="flex flex-col gap-1.5">
      <p aria-hidden className="text-text-muted text-center text-[0.6875rem] font-semibold">
        {label}
      </p>
      <div
        ref={list}
        role="listbox"
        aria-label={label}
        onKeyDown={(event) => moveFocus(event, '[role="option"]', 'vertical')}
        className="relative flex h-56 snap-y [scrollbar-width:thin] flex-col gap-0.5 overflow-y-auto overscroll-contain px-1"
      >
        {options.map((option, index) => {
          const selected = option === value;
          return (
            <button
              key={option}
              ref={selected || (!value && index === 0) ? initialRef : undefined}
              type="button"
              role="option"
              aria-selected={selected}
              tabIndex={selected || (!value && index === 0) ? 0 : -1}
              onClick={(event) => {
                center(list.current, event.currentTarget, 'smooth');
                onPick(option);
              }}
              className={cx(
                'rounded-field h-9 w-14 shrink-0 snap-center text-sm tabular-nums transition-[background-color,color] duration-(--duration-fast) ease-out',
                selected
                  ? 'bg-role-strong text-on-role font-semibold'
                  : 'text-text can-hover:bg-surface-muted',
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface TimeColumnsProps {
  value: string;
  step?: number | undefined;
  onPick: (time: string, done: boolean) => void;
  initialRef?: RefObject<HTMLButtonElement | null>;
}

export function TimeColumns({ value, step = 5, onPick, initialRef }: TimeColumnsProps) {
  const { t } = useTranslation();
  const [hour = '', minute = ''] = /^\d{2}:\d{2}/.test(value) ? value.split(':') : [];
  return (
    <div className="divide-border flex justify-center divide-x">
      <Column
        label={t('picker.hours')}
        options={HOURS}
        value={hour}
        initialRef={initialRef}
        onPick={(next) => onPick(`${next}:${minute || '00'}`, false)}
      />
      <Column
        label={t('picker.minutes')}
        options={minutesFor(step, minute.slice(0, 2))}
        value={minute.slice(0, 2)}
        onPick={(next) => onPick(`${hour || '08'}:${next}`, true)}
      />
    </div>
  );
}
