import { useRef } from 'react';
import { pill } from '@components/ui/styles';
import { scrollFadeClass, useScrollFade } from '@hooks/useScrollFade';
import { cx } from '@lib/cx';

export interface SuggestionChipsProps {
  label: string;
  items: readonly string[];
  disabled?: boolean;
  stacked?: boolean;
  onPick: (text: string) => void;
}

export function SuggestionChips({
  label,
  items,
  disabled = false,
  stacked = false,
  onPick,
}: SuggestionChipsProps) {
  const rowRef = useRef<HTMLUListElement>(null);
  const fade = useScrollFade(rowRef, !stacked, items);
  if (items.length === 0) return null;
  return (
    <ul
      ref={rowRef}
      aria-label={label}
      data-fade={fade}
      className={cx(
        'flex gap-2',
        stacked
          ? 'flex-col items-start'
          : cx(
              '-mx-3 [scrollbar-width:none] overflow-x-auto overscroll-x-contain px-3 [&::-webkit-scrollbar]:hidden',
              scrollFadeClass,
            ),
      )}
    >
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="shrink-0">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(item)}
            className={cx(
              pill.base,
              pill.idle,
              'pressable:scale-97 min-h-10 px-3.5 text-[0.8125rem] disabled:cursor-not-allowed disabled:opacity-50',
              stacked ? 'text-start' : 'whitespace-nowrap',
            )}
          >
            {item}
          </button>
        </li>
      ))}
    </ul>
  );
}
