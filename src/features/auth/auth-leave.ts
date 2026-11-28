import { useCallback, useSyncExternalStore, type MouseEvent } from 'react';
import { useNavigate, type NavigateOptions, type To } from 'react-router';
import { motionAllowed } from '@lib/motion';

export type AuthLeave = 'page' | 'app';

interface Leaving {
  kind: AuthLeave;
  path: string;
}

const LEAVE_MS = 240;
const CROSSFADE_MS = 900;

let crossfade: ReturnType<typeof setTimeout> | undefined;

let leaving: Leaving | null = null;
const listeners = new Set<() => void>();

function publish(next: Leaving | null) {
  leaving = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAuthLeaving(path: string): AuthLeave | null {
  const current = useSyncExternalStore(
    subscribe,
    () => leaving,
    () => null,
  );
  return current?.path === path ? current.kind : null;
}

export function leaveAuth(kind: AuthLeave): Promise<void> {
  if (!motionAllowed()) return Promise.resolve();
  publish({ kind, path: window.location.pathname });
  const root = document.documentElement;
  root.dataset.authLeave = kind;
  clearTimeout(crossfade);
  if (kind === 'page' && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
  return new Promise((resolve) => setTimeout(resolve, LEAVE_MS));
}

export function isPlainClick(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function endAuthLeave() {
  if (leaving) publish(null);
  clearTimeout(crossfade);
  crossfade = setTimeout(() => delete document.documentElement.dataset.authLeave, CROSSFADE_MS);
}

export function useAuthNavigate() {
  const navigate = useNavigate();
  return useCallback(
    async (to: To, options?: NavigateOptions, kind: AuthLeave = 'page') => {
      await leaveAuth(kind);
      try {
        await navigate(to, { viewTransition: true, ...options });
      } finally {
        endAuthLeave();
      }
    },
    [navigate],
  );
}
