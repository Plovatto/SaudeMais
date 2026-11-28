import type { ReactNode } from 'react';
import { useDelayedLoading } from '@hooks/useDelayedLoading';
import { Swap } from './Swap';

export interface LoadedProps {
  when: boolean;
  fallback: ReactNode;
  children: ReactNode;
  className?: string;
}

export const loadedFade = 'motion-safe:animate-fade';

export function Loaded({ when, fallback, children, className }: LoadedProps) {
  const { loading, visible } = useDelayedLoading(!when);
  return (
    <Swap state={loading ? 'loading' : 'ready'} waiting={loading && !visible}>
      {loading ? fallback : <div className={className}>{children}</div>}
    </Swap>
  );
}
