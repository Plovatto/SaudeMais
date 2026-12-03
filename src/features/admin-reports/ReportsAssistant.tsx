import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarRange, LuPanelRightClose, LuSparkles } from 'react-icons/lu';
import { AssistantIntro } from '@components/assistant/AssistantIntro';
import { AssistantMark } from '@components/assistant/AssistantMark';
import { AssistantPanel, SHEET_PANEL_HEIGHT } from '@components/assistant/AssistantPanel';
import type { AssistantPeriod } from '@components/assistant/assistant-types';
import { formatPeriod } from '@components/assistant/cards/card-format';
import { NewConversationButton } from '@components/assistant/NewConversationButton';
import { useAssistantConversation, type AssistantConversation } from '@components/assistant/useAssistant';
import { Button, Drawer, IconButton, Reveal, useToast } from '@components/ui';
import { usePresence } from '@hooks/usePresence';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { CopyAnswerButton } from './CopyAnswerButton';
import { ReportsAssistantSummary } from './ReportsAssistantSummary';
import { REPORTS_ASSISTANT_ID, REPORTS_SCOPE, type ReportsAssistantControl } from './useReportsAssistant';

const STARTER_KEYS = ['reports.start.changed', 'reports.start.compare', 'reports.start.doctors'] as const;

const DRAWER_PANEL_HEIGHT = cx(
  SHEET_PANEL_HEIGHT,
  'sm:h-[calc(min(760px,100dvh-2rem)-63px)] lg:h-[calc(100dvh-62px)]',
);

export interface ReportsAssistantToggleProps {
  control: ReportsAssistantControl;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

export function ReportsAssistantToggle({ control, buttonRef }: ReportsAssistantToggleProps) {
  const { t } = useTranslation('assistant');
  if (!control.available) return null;
  const pressed = control.docked && control.open;
  return (
    <Button
      ref={buttonRef}
      variant={pressed ? 'soft' : 'secondary'}
      icon={pressed ? <LuPanelRightClose /> : <LuSparkles />}
      aria-label={t('reports.open')}
      aria-expanded={control.open}
      aria-controls={pressed ? REPORTS_ASSISTANT_ID : undefined}
      aria-haspopup={control.docked ? undefined : 'dialog'}
      onClick={() => control.setOpen(!pressed)}
    >
      <span aria-hidden className="lg:hidden">
        {t('reports.openShort')}
      </span>
      <span aria-hidden className="max-lg:hidden">
        {t('reports.open')}
      </span>
    </Button>
  );
}

function ContextBar({
  conversation,
  period,
}: {
  conversation: AssistantConversation;
  period: AssistantPeriod;
}) {
  const { t } = useTranslation('assistant');
  const usage = conversation.state.data?.usage;
  const range = formatPeriod(period);
  return (
    <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-2.5">
      <p className="bg-surface-strong text-text-secondary inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums">
        <LuCalendarRange aria-hidden className="mb-px size-3.5 shrink-0" />
        <span aria-hidden className="truncate">
          {range}
        </span>
        <span className="sr-only">{t('reports.period', { period: range })}</span>
      </p>
      <Reveal value={usage} className="shrink-0">
        {({ used, limit }) => (
          <p className="text-text-muted flex items-center gap-2 text-xs tabular-nums">
            <span aria-hidden className="bg-surface-strong h-1 w-10 overflow-hidden rounded-full">
              <span
                className="bg-role-strong block h-full rounded-full motion-safe:transition-[width] motion-safe:duration-(--duration-base) motion-safe:ease-out"
                style={{ width: `${Math.min(100, (used / Math.max(limit, 1)) * 100)}%` }}
              />
            </span>
            <span aria-hidden>{t('reports.usage', { used, limit })}</span>
            <span className="sr-only">{t('reports.usageLabel', { used, limit })}</span>
          </p>
        )}
      </Reveal>
    </div>
  );
}

interface BodyProps {
  conversation: AssistantConversation;
  period: AssistantPeriod;
  onApplyPeriod: (period: AssistantPeriod) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  consentRef: RefObject<HTMLButtonElement | null>;
}

function ReportsAssistantBody({ conversation, period, onApplyPeriod, inputRef, consentRef }: BodyProps) {
  const { t } = useTranslation('assistant');
  const data = conversation.state.data;
  const consentRequired = data?.consentRequired ?? false;
  const exhausted = data ? data.usage.used >= data.usage.limit : false;
  const suggestions = data?.suggestions ?? [];
  const starters = suggestions.length > 0 ? suggestions : STARTER_KEYS.map((key) => t(key));
  return (
    <>
      <ContextBar conversation={conversation} period={period} />
      <AssistantPanel
        conversation={conversation}
        role={REPORTS_SCOPE.role}
        welcome={<AssistantIntro heading={t('reports.welcome.heading')} intro={t('reports.welcome.intro')} />}
        lead={
          <ReportsAssistantSummary
            scope={REPORTS_SCOPE}
            period={period}
            locked={consentRequired || exhausted || conversation.sending}
            lockedHint={
              consentRequired
                ? t('reports.summary.consent')
                : exhausted
                  ? t('reports.summary.limit')
                  : undefined
            }
          />
        }
        messageActions={(message) =>
          message.author === 'model' && (message.text.trim() !== '' || message.cards.length > 0) ? (
            <CopyAnswerButton message={message} />
          ) : undefined
        }
        starters={starters}
        context={{ screen: 'admin.reports', period }}
        onApplyPeriod={onApplyPeriod}
        inputRef={inputRef}
        consentRef={consentRef}
      />
    </>
  );
}

export interface ReportsAssistantProps {
  control: ReportsAssistantControl;
  period: AssistantPeriod;
  onApplyPeriod: (period: AssistantPeriod) => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
}

export function ReportsAssistant({ control, period, onApplyPeriod, toggleRef }: ReportsAssistantProps) {
  const { t } = useTranslation('assistant');
  const { show } = useToast();
  const conversation = useAssistantConversation(REPORTS_SCOPE);
  const titleId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const consentRef = useRef<HTMLButtonElement>(null);
  const { open, docked, setOpen } = control;
  const dockOpen = open && docked;
  const presence = usePresence(dockOpen, MOTION_MS.baseExit);
  const previous = useRef<{ open: boolean; docked: boolean } | undefined>(undefined);

  useEffect(() => {
    if (!control.available) return;
    const before = previous.current;
    previous.current = { open: dockOpen, docked };
    if (!before?.docked || !docked || before.open === dockOpen) return;
    const target = dockOpen ? (consentRef.current ?? inputRef.current) : toggleRef.current;
    target?.focus({ preventScroll: true });
  }, [control.available, dockOpen, docked, toggleRef]);

  if (!control.available) return null;

  const apply = (next: AssistantPeriod) => {
    onApplyPeriod(next);
    show({ tone: 'success', message: t('reports.applied', { period: formatPeriod(next) }) });
    if (!docked) setOpen(false);
  };

  const body = (
    <ReportsAssistantBody
      conversation={conversation}
      period={period}
      onApplyPeriod={apply}
      inputRef={inputRef}
      consentRef={consentRef}
    />
  );

  const newConversation = (
    <NewConversationButton conversation={conversation} onReset={() => inputRef.current?.focus()} />
  );

  if (!docked)
    return (
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={t('reports.title')}
        actions={newConversation}
        tall
      >
        {open && <div className={cx(DRAWER_PANEL_HEIGHT, 'flex flex-col')}>{body}</div>}
      </Drawer>
    );

  if (!presence.mounted) return null;

  return (
    <div data-dock-fill className="sticky top-4 flex min-h-[420px] shrink-0 flex-col print:hidden">
      <aside
        id={REPORTS_ASSISTANT_ID}
        aria-labelledby={titleId}
        inert={presence.leaving}
        className={cx(
          'border-border bg-surface shadow-card flex min-h-0 w-[380px] flex-1 flex-col overflow-hidden rounded-[20px] border 2xl:w-[420px]',
          presence.leaving ? 'motion-safe:animate-fade-out' : 'motion-safe:animate-panel',
        )}
      >
        <header className="flex items-center gap-3 py-2.5 ps-4 pe-2">
          <AssistantMark className="size-9 [&_svg]:size-[18px]" />
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 id={titleId} className="text-text text-[0.9375rem] leading-tight font-semibold">
              {t('reports.title')}
            </h2>
            <p className="text-text-muted truncate text-xs">{t('reports.subtitle')}</p>
          </div>
          {newConversation}
          <IconButton
            label={t('reports.collapse')}
            icon={<LuPanelRightClose />}
            onClick={() => setOpen(false)}
          />
        </header>
        {body}
      </aside>
    </div>
  );
}

export function ReportsAssistantLayout({
  control,
  children,
  aside,
}: {
  control: ReportsAssistantControl;
  children: ReactNode;
  aside: ReactNode;
}) {
  return (
    <div className={cx(control.available && control.docked && 'flex items-start gap-5')}>
      <div className="min-w-0 flex-1">{children}</div>
      {aside}
    </div>
  );
}
