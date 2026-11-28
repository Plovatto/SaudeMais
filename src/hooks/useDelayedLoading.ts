import { useEffect, useRef, useState } from 'react';

export const LOADER_DELAY_MS = 150;
export const LOADER_MIN_MS = 300;

type Phase = 'idle' | 'waiting' | 'shown';

export interface DelayedLoading {
  loading: boolean;
  visible: boolean;
}

export function useDelayedLoading(pending: boolean): DelayedLoading {
  const [phase, setPhase] = useState<Phase>(pending ? 'waiting' : 'idle');
  const shownAt = useRef(0);

  if (pending && phase === 'idle') setPhase('waiting');
  if (!pending && phase === 'waiting') setPhase('idle');

  useEffect(() => {
    if (phase === 'waiting') {
      const timer = setTimeout(() => {
        shownAt.current = Date.now();
        setPhase('shown');
      }, LOADER_DELAY_MS);
      return () => clearTimeout(timer);
    }
    if (phase === 'shown' && !pending) {
      const left = LOADER_MIN_MS - (Date.now() - shownAt.current);
      const timer = setTimeout(() => setPhase('idle'), Math.max(0, left));
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, pending]);

  return { loading: phase !== 'idle', visible: phase === 'shown' };
}
