import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { FormAlert, Reveal, Spinner } from '@components/ui';
import type { Role } from '@constants/areas';
import { cascade } from '@lib/cascade';
import { MOTION_MS, motionAllowed } from '@lib/motion';
import type { AssistantMessage, AssistantPeriod, AssistantSendBody } from './assistant-types';
import { CardActionsContext } from './cards/card-context';
import { plainText } from './cards/card-text';
import { Composer } from './Composer';
import { ConsentNotice } from './ConsentNotice';
import { MessageBubble } from './MessageBubble';
import { SuggestionChips } from './SuggestionChips';
import { TypingIndicator } from './TypingIndicator';
import { assistantError, isPendingMessage, type AssistantConversation } from './useAssistant';
import { useButtonAction } from './useButtonAction';

export const SHEET_PANEL_HEIGHT = 'h-[calc(85dvh-133px)]';

const SCROLL_GAP_PX = 16;
const USAGE_WARNING_SHARE = 0.2;
const USAGE_WARNING_MIN = 5;

export interface AssistantPanelProps {
  conversation: AssistantConversation;
  role: Role;
  welcome: ReactNode;
  lead?: ReactNode;
  messageActions?: (message: AssistantMessage) => ReactNode;
  starters: readonly string[];
  context?: AssistantSendBody['context'];
  onNavigate?: () => void;
  onApplyPeriod?: (period: AssistantPeriod) => void;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  consentRef?: RefObject<HTMLButtonElement | null>;
}

function UsageNote({ used, limit }: { used: number; limit: number }) {
  const { t } = useTranslation('assistant');
  const left = Math.max(0, limit - used);
  if (left > Math.max(USAGE_WARNING_MIN, Math.round(limit * USAGE_WARNING_SHARE))) return null;
  return (
    <p className="text-text-muted px-4 text-center text-xs tabular-nums">
      {left === 0 ? t('usage.none') : t('usage.left', { count: left })}
    </p>
  );
}

export function AssistantPanel({
  conversation,
  role,
  welcome,
  lead,
  messageActions,
  starters,
  context,
  onNavigate,
  onApplyPeriod,
  inputRef,
  consentRef,
}: AssistantPanelProps) {
  const { t } = useTranslation('assistant');
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const data = conversation.state.data;
  const messages = data?.messages ?? [];
  const [initialIds] = useState(() => new Set(messages.map((message) => message.id)));
  const usage = data?.usage ?? { used: 0, limit: 1 };
  const exhausted = usage.used >= usage.limit;
  const consentRequired = data?.consentRequired ?? false;
  const { sending } = conversation;
  const busy = sending || conversation.resetting;
  const locked = busy || exhausted || consentRequired;
  const empty = messages.length === 0;
  const welcomeRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = welcomeRef.current;
    if (!empty || !node) return;
    return cascade(node, { start: MOTION_MS.base, offscreen: true });
  }, [empty]);

  const sendText = (text: string) => {
    if (locked) return;
    conversation.send(text, context, () => setDraft((current) => current || text));
  };

  const actions = useButtonAction({
    role,
    onPrompt: sendText,
    ...(onNavigate && { onNavigate }),
    ...(onApplyPeriod && { onApplyPeriod }),
  });

  const last = messages.at(-1);
  const freshReply = last?.author === 'model' && !initialIds.has(last.id) ? last : undefined;
  const chips = !sending && last?.author === 'model' ? last.suggestions : [];
  const error = conversation.sendError ?? conversation.resolveError ?? conversation.resetError;

  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || (messages.length === 0 && !sending)) return;
    const behavior = initialIds.size === messages.length || !motionAllowed() ? 'auto' : 'smooth';
    const reply = freshReply
      ? scroller.querySelector<HTMLElement>(`[data-message="${CSS.escape(freshReply.id)}"]`)
      : null;
    const top = reply ? reply.offsetTop - SCROLL_GAP_PX : scroller.scrollHeight;
    if (behavior === 'auto') scroller.scrollTop = top;
    else scroller.scrollTo({ top, behavior });
  }, [messages.length, sending, freshReply, initialIds]);

  if (!data)
    return (
      <div className="grid flex-1 place-items-center">
        <Spinner className="text-role-text size-6" />
      </div>
    );

  return (
    <CardActionsContext
      value={{
        run: actions.run,
        isBusy: actions.isBusy,
        resolve: conversation.resolve,
        resolving: conversation.resolving,
        locked,
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollRef}
          className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pt-2.5 pb-5"
        >
          {lead}
          <Reveal value={empty || null}>
            {() => (
              <div ref={welcomeRef} data-cascade className="flex flex-col gap-6 pt-1.5">
                {welcome}
                <SuggestionChips
                  stacked
                  label={t('welcome.starters')}
                  items={consentRequired ? [] : starters}
                  disabled={locked}
                  onPick={sendText}
                />
              </div>
            )}
          </Reveal>
          {!empty && (
            <ul aria-label={t('conversation.label')} className="flex flex-col gap-4">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  fresh={!initialIds.has(message.id) || isPendingMessage(message)}
                  actions={messageActions?.(message)}
                />
              ))}
            </ul>
          )}
          {sending && (
            <div className="mt-4">
              <TypingIndicator />
            </div>
          )}
          {error !== null && (
            <div className="mt-4">
              <FormAlert>{assistantError(error)}</FormAlert>
            </div>
          )}
          <p aria-live="polite" className="sr-only">
            {freshReply ? plainText(freshReply.text) : ''}
          </p>
        </div>
        <footer className="border-border bg-surface flex flex-col gap-2.5 border-t px-3 pt-3 pb-3">
          {consentRequired ? (
            <ConsentNotice
              onAccept={conversation.consent}
              accepting={conversation.consenting}
              error={conversation.consentError}
              {...(consentRef && { buttonRef: consentRef })}
            />
          ) : (
            <>
              <SuggestionChips
                label={t('conversation.suggestions')}
                items={chips}
                disabled={locked}
                onPick={sendText}
              />
              <Composer
                value={draft}
                onChange={setDraft}
                onSend={(text) => {
                  setDraft('');
                  sendText(text);
                }}
                sending={busy}
                disabled={exhausted}
                {...(inputRef && { inputRef })}
              />
              <UsageNote used={usage.used} limit={usage.limit} />
            </>
          )}
        </footer>
      </div>
    </CardActionsContext>
  );
}
