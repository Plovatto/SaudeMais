import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuSparkles, LuX } from 'react-icons/lu';
import { AssistantMark } from '@components/assistant/AssistantMark';
import { AssistantPanel, SHEET_PANEL_HEIGHT } from '@components/assistant/AssistantPanel';
import { screenOf } from '@components/assistant/assistant-screens';
import { NewConversationButton } from '@components/assistant/NewConversationButton';
import { useAssistantConversation } from '@components/assistant/useAssistant';
import { CloseButton, Drawer } from '@components/ui';
import type { Role } from '@constants/areas';
import { useCanonicalPathname } from '@hooks/useCanonicalPathname';
import { useMediaQuery } from '@hooks/useMediaQuery';
import { usePresence } from '@hooks/usePresence';
import { SHEET_QUERY } from '@hooks/useSheetDrag';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { AssistantWelcome } from './AssistantWelcome';
import { useStarters } from './useStarters';

const SCREENS_WITH_OWN_ASSISTANT: ReadonlySet<string> = new Set(['admin.reports']);

const DOCK =
  'fixed end-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] lg:end-6 lg:bottom-6 print:hidden';

const WINDOW_HEIGHT =
  'h-[min(620px,calc(100dvh-7.25rem-env(safe-area-inset-bottom)))] lg:h-[min(620px,calc(100dvh-3rem))]';

export interface AssistantWidgetProps {
  role: Role;
  flow?: boolean;
}

export function AssistantWidget({ role, flow = false }: AssistantWidgetProps) {
  const { t } = useTranslation('assistant');
  const conversation = useAssistantConversation({ mode: 'help', role });
  const [open, setOpen] = useState(false);
  const screen = screenOf(useCanonicalPathname());
  const ownAssistant = screen !== undefined && SCREENS_WITH_OWN_ASSISTANT.has(screen);
  if (open && ownAssistant) setOpen(false);
  const sheet = useMediaQuery(SHEET_QUERY);
  const floating = open && !sheet;
  const presence = usePresence(floating, MOTION_MS.slowExit);
  const titleId = useId();
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const consentRef = useRef<HTMLButtonElement>(null);
  const wasFloating = useRef(false);
  const data = conversation.state.data;
  const starters = useStarters(role, data?.suggestions ?? []);

  useEffect(() => {
    if (floating) (consentRef.current ?? inputRef.current)?.focus();
    else if (wasFloating.current) launcherRef.current?.focus();
    wasFloating.current = floating;
  }, [floating]);

  if (!data?.enabled || ownAssistant) return null;

  const close = () => setOpen(false);

  const newConversation = (
    <NewConversationButton conversation={conversation} onReset={() => inputRef.current?.focus()} />
  );

  const panel = (body: ReactNode = null) => (
    <>
      {body}
      <AssistantPanel
        conversation={conversation}
        role={role}
        welcome={<AssistantWelcome role={role} />}
        starters={starters}
        {...(screen && { context: { screen } })}
        {...(sheet && { onNavigate: close })}
        inputRef={inputRef}
        consentRef={consentRef}
      />
    </>
  );

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        data-assistant-launcher
        data-vt="launcher"
        aria-label={floating ? t('launcher.close') : t('launcher.open')}
        aria-expanded={open}
        aria-haspopup="dialog"
        inert={floating}
        onClick={() => setOpen((current) => !current)}
        className={cx(
          DOCK,
          'bg-role-strong text-on-role can-hover:bg-role-strong-hover pressable:scale-95 z-40 grid size-[52px] place-items-center rounded-full shadow-[0_10px_24px_-10px_var(--role-glow),0_2px_6px_rgb(16_42_41/0.16)] transition-[scale,background-color,opacity] duration-(--duration-fast) ease-out sm:size-14 [&_svg]:size-6',
          'motion-safe:animate-pop',
          flow && 'max-lg:hidden',
          '[html:has([data-cta-bar])_&]:max-lg:hidden',
          '[html:has([role=menu])_&]:pointer-events-none [html:has([role=menu])_&]:opacity-0',
          floating && 'opacity-0',
        )}
      >
        {open ? <LuX aria-hidden /> : <LuSparkles aria-hidden />}
      </button>
      {presence.mounted && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          inert={presence.leaving}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            event.preventDefault();
            close();
          }}
          className={cx(DOCK, WINDOW_HEIGHT, 'z-40 flex w-[400px] max-w-[calc(100vw-2rem)] flex-col')}
        >
          <div
            aria-hidden
            className={cx(
              'shadow-overlay pointer-events-none absolute inset-0 rounded-[20px]',
              presence.leaving
                ? 'motion-safe:animate-fade-away'
                : 'motion-safe:animate-fade motion-safe:[animation-delay:var(--duration-fast)]',
            )}
          />
          <div
            className={cx(
              'border-border bg-surface relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border',
              presence.leaving ? 'motion-safe:animate-window-out' : 'motion-safe:animate-window-in',
            )}
          >
            {panel(
              <header className="border-border flex items-center gap-3 border-b py-2.5 ps-4 pe-2">
                <AssistantMark className="size-9 [&_svg]:size-[18px]" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h2 id={titleId} className="text-text text-[0.9375rem] leading-tight font-semibold">
                    {t('title')}
                  </h2>
                  <p className="text-text-muted truncate text-xs">{t(`header.${role}`)}</p>
                </div>
                <div className="-me-0.5 flex items-center">
                  {newConversation}
                  <CloseButton onClick={close} className="[&_svg]:size-5" />
                </div>
              </header>,
            )}
          </div>
        </section>
      )}
      <Drawer open={open && sheet} onClose={close} title={t('title')} actions={newConversation} tall>
        {open && sheet && <div className={cx(SHEET_PANEL_HEIGHT, 'flex flex-col')}>{panel()}</div>}
      </Drawer>
    </>
  );
}
