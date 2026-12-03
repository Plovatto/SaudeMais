import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCircleAlert, LuCircleCheck, LuInfo } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { focusMain } from '@lib/focus';
import { useFlip } from '@hooks/useFlip';
import { useSwipeDismiss } from '@hooks/useSwipeDismiss';
import { usePresenceList } from '@hooks/usePresenceList';
import { MOTION_MS } from '@lib/motion';
import { CloseButton } from './CloseButton';
import { Button } from './Button';
import { ToastContext, type ToastAction, type ToastInput, type ToastTone } from './toast-context';

export const TOAST_DURATION_MS = 5000;
const TOAST_EXIT_MS = MOTION_MS.baseExit;
const MAX_TRANSIENT_TOASTS = 3;

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  persistent: boolean;
  action: ToastAction | undefined;
}

const isSticky = (toast: ToastItem) => toast.tone === 'danger' || toast.persistent;

const tones = {
  success: {
    icon: <LuCircleCheck />,
    card: 'border-success/35',
    accent: 'bg-success',
    badge: 'bg-success dark:bg-success-strong text-on-success shadow-[0_10px_18px_-8px_var(--success-glow)]',
    track: 'bg-success/15',
  },
  danger: {
    icon: <LuCircleAlert />,
    card: 'border-danger/40',
    accent: 'bg-danger',
    badge: 'bg-danger dark:bg-danger-strong text-on-danger shadow-[0_10px_18px_-8px_var(--danger-glow)]',
    track: 'bg-danger/15',
  },
  info: {
    icon: <LuInfo />,
    card: 'border-role-strong/35',
    accent: 'bg-role-strong',
    badge: 'bg-role-strong text-on-role shadow-[0_10px_18px_-8px_var(--role-glow)]',
    track: 'bg-role-strong/15',
  },
};

interface ToastProps {
  toast: ToastItem;
  leaving: boolean;
  onDismiss: (id: number) => void;
}

function Toast({ toast, leaving, onDismiss }: ToastProps) {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const remaining = useRef(TOAST_DURATION_MS);
  const returnFocus = useRef<HTMLElement | null>(null);
  const sticky = isSticky(toast);
  const paused = hovered || focused || sticky;
  const look = tones[toast.tone];

  useEffect(() => {
    if (paused || leaving) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => onDismiss(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - startedAt;
    };
  }, [paused, leaving, toast.id, onDismiss]);

  const close = () => {
    if (returnFocus.current?.isConnected) returnFocus.current.focus();
    else focusMain();
    onDismiss(toast.id);
  };
  const swipe = useSwipeDismiss(() => onDismiss(toast.id));

  return (
    <div
      data-flip
      inert={leaving}
      {...swipe}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => {
        setFocused(true);
        const from = event.relatedTarget;
        if (from instanceof HTMLElement && !event.currentTarget.contains(from)) returnFocus.current = from;
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className={cx(
        'bg-surface text-text shadow-overlay relative flex w-full max-w-[400px] touch-pan-y items-center gap-3.5 overflow-hidden rounded-[18px] border py-4 ps-5 pe-2.5',
        look.card,
        leaving
          ? 'motion-safe:animate-toast-out lg:motion-safe:animate-toast-out-down'
          : 'motion-safe:animate-toast-in lg:motion-safe:animate-toast-in-up pointer-events-auto',
      )}
    >
      <span aria-hidden className={cx('absolute inset-y-0 start-0 w-1.5', look.accent)} />
      <span
        aria-hidden
        className={cx('grid size-11 shrink-0 place-items-center rounded-[14px] text-[1.375rem]', look.badge)}
      >
        {look.icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span aria-hidden className="text-[0.9375rem] leading-tight font-bold tracking-[-0.01em]">
          {t(`toast.${toast.tone}.title`)}
        </span>
        <span className="text-text-secondary text-sm leading-snug font-medium">
          <span className="sr-only">{t(`toast.${toast.tone}.prefix`)}</span>
          {toast.message}
        </span>
      </span>
      {toast.action && (
        <Button size="sm" onClick={toast.action.onClick} className="shrink-0">
          {toast.action.label}
        </Button>
      )}
      <CloseButton label={t('toast.dismiss')} onClick={close} className="shrink-0" />
      {!sticky && (
        <span aria-hidden className={cx('absolute inset-x-0 bottom-0 h-1', look.track)}>
          <span
            style={{
              animationDuration: `${TOAST_DURATION_MS}ms`,
              animationPlayState: paused || leaving ? 'paused' : 'running',
            }}
            className={cx('motion-safe:animate-toast-timer block h-full origin-left', look.accent)}
          />
        </span>
      )}
    </div>
  );
}

const toastKey = (toast: ToastItem) => String(toast.id);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(({ message, tone = 'info', persistent = false, action }: ToastInput) => {
    nextId.current += 1;
    const toast: ToastItem = { id: nextId.current, message, tone, persistent, action };
    setToasts((current) => {
      const next = [...current, toast];
      const transient = (item: ToastItem) => !isSticky(item);
      const excess = next.filter(transient).length - MAX_TRANSIENT_TOASTS;
      let dropped = 0;
      return next.filter((item) => !transient(item) || dropped++ >= excess);
    });
  }, []);

  const value = useMemo(() => ({ show }), [show]);
  const stack = useRef<HTMLDivElement>(null);
  const entries = usePresenceList(toasts, toastKey, TOAST_EXIT_MS);
  useFlip(stack, entries.map((entry) => `${entry.key}:${entry.state}`).join(), 'viewport');
  const regions = [
    { role: 'alert', entries: entries.filter((entry) => entry.item.tone === 'danger') },
    { role: 'status', entries: entries.filter((entry) => entry.item.tone !== 'danger') },
  ] as const;

  return (
    <ToastContext value={value}>
      {children}
      <div
        ref={stack}
        data-vt="toast"
        className="pointer-events-none fixed inset-x-0 top-[calc(0.75rem+env(safe-area-inset-top))] z-[110] flex flex-col items-center gap-3 ps-[max(0.75rem,env(safe-area-inset-left))] pe-[max(0.75rem,env(safe-area-inset-right))] lg:inset-x-auto lg:end-[calc(2rem+env(safe-area-inset-right))] lg:top-auto lg:bottom-[calc(2rem+env(safe-area-inset-bottom))] lg:w-[400px] lg:items-end lg:ps-0 lg:pe-0"
      >
        {regions.map(({ role, entries: shown }) => (
          <div
            key={role}
            role={role}
            aria-atomic="false"
            className="flex w-full flex-col items-center gap-3 lg:items-end"
          >
            {shown.map((entry) => (
              <Toast
                key={entry.key}
                toast={entry.item}
                leaving={entry.state === 'leaving'}
                onDismiss={dismiss}
              />
            ))}
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
