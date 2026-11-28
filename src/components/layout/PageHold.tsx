import { useIsFetching } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { SwapHoldContext } from '@components/ui/swap-motion';
import { motionAllowed } from '@lib/motion';

export const PAGE_HOLD_MAX_MS = 2400;

export function PageHold({ children }: { children: ReactNode }) {
  const fetching = useIsFetching();
  const [held, setHeld] = useState(motionAllowed);

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(false), PAGE_HOLD_MAX_MS);
    return () => clearTimeout(timer);
  }, [held]);

  useEffect(() => {
    if (!held || fetching > 0) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setHeld(false));
    });
    return () => cancelAnimationFrame(frame);
  }, [held, fetching]);

  return <SwapHoldContext value={held}>{children}</SwapHoldContext>;
}
