import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { AssistantMark } from './AssistantMark';
import type { AssistantMessage } from './assistant-types';
import { AssistantCards } from './cards/AssistantCards';
import { Markdown } from './Markdown';

export interface MessageBubbleProps {
  message: AssistantMessage;
  fresh: boolean;
  actions?: ReactNode;
}

export function MessageBubble({ message, fresh, actions }: MessageBubbleProps) {
  const { t } = useTranslation('assistant');
  if (message.author === 'user')
    return (
      <li
        data-message={message.id}
        className={cx('flex justify-end ps-10', fresh && 'motion-safe:animate-lift origin-bottom-right')}
      >
        <p className="bg-role-strong text-on-role min-w-0 rounded-[18px] rounded-ee-[6px] px-3.5 py-2 text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap">
          <span className="sr-only">{t('conversation.you')}: </span>
          {message.text}
        </p>
      </li>
    );
  return (
    <li
      data-message={message.id}
      data-author="model"
      className={cx('flex items-start gap-2.5', fresh && 'motion-safe:animate-rise')}
    >
      <AssistantMark className="mt-0.5" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span className="sr-only">{t('conversation.assistant')}:</span>
        {message.text.trim() !== '' && (
          <div className="bg-surface-muted text-text max-w-full min-w-0 self-start rounded-[18px] rounded-ss-[6px] px-3.5 py-2.5 text-[0.9375rem] leading-relaxed break-words">
            <Markdown text={message.text} />
          </div>
        )}
        <AssistantCards cards={message.cards} />
        {actions}
      </div>
    </li>
  );
}
