import { useEffect, useState } from 'react';
import { motionAllowed } from '@lib/motion';

export interface Presence {
  mounted: boolean;
  leaving: boolean;
}

export function usePresence(open: boolean, exitMs: number): Presence {
  const [mounted, setMounted] = useState(open);

  if (open && !mounted) setMounted(true);
  if (!open && mounted && !motionAllowed()) setMounted(false);

  const leaving = mounted && !open;

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(timer);
  }, [leaving, exitMs]);

  return { mounted, leaving };
}
