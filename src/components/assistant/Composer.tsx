import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowUp } from 'react-icons/lu';
import { disabledState } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { MAX_MESSAGE_LENGTH } from './useAssistant';

const MAX_HEIGHT_PX = 128;
const COUNTER_FROM = 100;

export interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  sending: boolean;
  disabled?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

export function Composer({ value, onChange, onSend, sending, disabled = false, inputRef }: ComposerProps) {
  const { t } = useTranslation('assistant');
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const ref = inputRef ?? ownRef;
  const left = MAX_MESSAGE_LENGTH - value.length;
  const text = value.trim();
  const blocked = sending || disabled || text === '';

  useLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${Math.min(field.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [value, ref]);

  const submit = () => {
    if (!blocked) onSend(text);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-1.5"
    >
      <div
        className={cx(
          'border-border-strong bg-surface shadow-field can-hover:border-border-field flex items-end gap-2 rounded-[20px] border py-1.5 ps-4 pe-1.5 transition-[border-color,box-shadow] duration-(--duration-fast)',
          'has-[textarea:focus-visible]:border-role-strong has-[textarea:focus-visible]:shadow-[0_0_0_3px_var(--role-soft-strong)]',
          disabled && 'bg-surface-muted opacity-60 shadow-none',
        )}
      >
        <textarea
          ref={ref}
          rows={1}
          value={value}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={disabled}
          aria-label={t('composer.label')}
          placeholder={t('composer.placeholder')}
          enterKeyHint="send"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            submit();
          }}
          className="text-text placeholder:text-text-muted min-h-9 flex-1 resize-none bg-transparent py-[7px] text-base leading-[22px] outline-none focus-visible:outline-none disabled:cursor-not-allowed lg:text-[0.9375rem]"
        />
        <button
          type="submit"
          aria-label={t('composer.send')}
          aria-disabled={blocked || undefined}
          className={cx(
            'bg-role-strong text-on-role can-hover:bg-role-strong-hover pressable:scale-92 grid size-9 shrink-0 place-items-center rounded-full transition-[background-color,opacity,scale] duration-(--duration-fast) ease-out [&_svg]:size-[18px]',
            disabledState,
            blocked && 'cursor-not-allowed opacity-40',
          )}
        >
          <LuArrowUp aria-hidden />
        </button>
      </div>
      {left <= COUNTER_FROM && (
        <p
          aria-live="polite"
          className={cx(
            'px-4 text-end text-xs tabular-nums',
            left === 0 ? 'text-danger-text' : 'text-text-muted',
          )}
        >
          {t('composer.left', { count: left })}
        </p>
      )}
    </form>
  );
}
