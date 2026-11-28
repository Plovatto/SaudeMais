import type { ReactNode } from 'react';
import { Swap } from './Swap';

export interface LoadedProps {
  when: boolean;
  fallback: ReactNode;
  children: ReactNode;
  className?: string;
}

export const loadedFade = 'motion-safe:animate-fade';

export function Loaded({ when, fallback, children, className }: LoadedProps) {
  return (
    <Swap state={when ? 'ready' : 'loading'}>
      {when ? <div className={className}>{children}</div> : fallback}
    </Swap>
  );
}
