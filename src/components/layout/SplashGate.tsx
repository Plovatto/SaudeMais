import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { HOME_PAGE, publicPageOf } from '@config/site';
import { cx } from '@lib/cx';
import { sessionToken } from '@lib/auth/session';
import { useSession } from '@lib/auth/useSession';
import { SplashScreen } from './SplashScreen';

const SHOW_MS = 3000;
const SHOW_REDUCED_MS = 1000;
const LEAVE_MS = 600;

type Phase = 'show' | 'leave' | 'done';

const SPLASH_FLAG = 'saudemais:v1:splash-seen';

let seen = false;

const alreadySeen = () => {
  if (seen) return true;
  try {
    return sessionStorage.getItem(SPLASH_FLAG) === '1';
  } catch {
    return false;
  }
};

const visitorAtHome = () =>
  sessionToken() === null && publicPageOf(window.location.pathname)?.page.key === HOME_PAGE.key;

const markSeen = () => {
  seen = true;
  try {
    sessionStorage.setItem(SPLASH_FLAG, '1');
  } catch {
    return;
  }
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const LEAVE_ON = ['keydown', 'pointerdown'] as const;

export function SplashGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>(() => (alreadySeen() || visitorAtHome() ? 'done' : 'show'));
  const loading = useSession().status === 'loading';
  const blocking = phase === 'show' && loading;

  useLayoutEffect(() => {
    if (phase !== 'show') return;
    document.documentElement.dataset.splashing = '';
    return () => {
      delete document.documentElement.dataset.splashing;
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') return;
    const timer = setTimeout(
      () => {
        if (phase === 'show') markSeen();
        setPhase(phase === 'show' ? 'leave' : 'done');
      },
      phase === 'show' ? (reducedMotion() ? SHOW_REDUCED_MS : SHOW_MS) : LEAVE_MS,
    );
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'show' || blocking) return;
    const leave = () => {
      markSeen();
      setPhase('leave');
    };
    for (const type of LEAVE_ON) window.addEventListener(type, leave, { capture: true, once: true });
    return () => {
      for (const type of LEAVE_ON) window.removeEventListener(type, leave, { capture: true });
    };
  }, [phase, blocking]);

  return (
    <>
      <div inert={blocking} aria-hidden={blocking || undefined}>
        {children}
      </div>
      {phase !== 'done' && (
        <div
          data-splash-layer
          aria-hidden={!blocking || undefined}
          className={cx(
            'fixed inset-0 z-[100] transition-[opacity,scale] duration-(--duration-intro) ease-out',
            phase === 'leave' && 'pointer-events-none scale-105 opacity-0',
          )}
        >
          <SplashScreen />
        </div>
      )}
    </>
  );
}
