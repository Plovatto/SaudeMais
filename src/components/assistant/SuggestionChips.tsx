import { useId, useRef } from 'react';
import { LuArrowRight } from 'react-icons/lu';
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
  const labelId = useId();
  const fade = useScrollFade(rowRef, !stacked, items);
  if (items.length === 0) return null;
  const list = (
    <ul
      ref={rowRef}
      aria-label={stacked ? undefined : label}
      aria-labelledby={stacked ? labelId : undefined}
      data-fade={fade}
      data-cascade={stacked || undefined}
      className={cx(
        'flex gap-2',
        stacked
          ? 'flex-col gap-1.5'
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
              'pressable:scale-97 disabled:cursor-not-allowed disabled:opacity-50',
              stacked
                ? 'group text-text bg-surface-muted can-hover:bg-role-soft can-hover:text-role-text rounded-tile flex min-h-10 w-full items-center gap-3 px-3.5 py-2 text-start text-[0.8125rem] font-medium transition-colors duration-(--duration-fast)'
                : cx(pill.base, pill.idle, 'min-h-10 px-3.5 text-[0.8125rem] whitespace-nowrap'),
            )}
          >
            {stacked ? (
              <>
                <span className="min-w-0 flex-1">{item}</span>
                <LuArrowRight
                  aria-hidden
                  className="text-role-text size-3.5 shrink-0 transition-transform duration-(--duration-base) ease-out group-hover:translate-x-0.5"
                />
              </>
            ) : (
              item
            )}
          </button>
        </li>
      ))}
    </ul>
  );
  if (!stacked) return list;
  return (
    <div data-cascade className="flex flex-col gap-2">
      <p id={labelId} className="text-text-muted text-xs font-semibold">
        {label}
      </p>
      {list}
    </div>
  );
}
