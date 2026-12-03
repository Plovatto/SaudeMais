import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { AssistantMark } from './AssistantMark';
import { bubble } from './bubble-styles';

const DOTS = ['0ms', '160ms', '320ms'];

export function TypingIndicator({ bubbleClassName }: { bubbleClassName?: string }) {
  const { t } = useTranslation('assistant');
  return (
    <div role="status" className="motion-safe:animate-fade flex items-center gap-2.5">
      <AssistantMark />
      <span className={cx(bubble.model, 'inline-flex h-9 items-center gap-1', bubbleClassName)}>
        <span className="sr-only">{t('conversation.typing')}</span>
        {DOTS.map((delay) => (
          <span
            key={delay}
            aria-hidden
            className="bg-text-muted motion-safe:animate-typing size-1.5 rounded-full"
            style={{ animationDelay: delay }}
          />
        ))}
      </span>
    </div>
  );
}
