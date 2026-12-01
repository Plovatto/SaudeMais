import { useEffect, useState } from 'react';
import { useNavigation } from 'react-router';
import { usePresence } from '@hooks/usePresence';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';

export const NAV_PROGRESS_DELAY_MS = 150;

export function NavProgress() {
  const busy = useNavigation().state !== 'idle';
  const [late, setLate] = useState(false);

  if (!busy && late) setLate(false);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setLate(true), NAV_PROGRESS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [busy]);

  const { mounted, leaving } = usePresence(busy && late, MOTION_MS.baseExit);
  if (!mounted) return null;

  return (
    <div
      aria-hidden
      data-nav-progress
      data-vt="progress"
      className={cx(
        'pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden print:hidden',
        leaving && 'motion-safe:animate-fade-away',
      )}
    >
      <div className="bg-role-strong motion-safe:animate-progress-bar h-full origin-left motion-reduce:opacity-60" />
    </div>
  );
}
