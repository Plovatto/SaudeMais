import type { ReactNode } from 'react';
import { useWaited } from '@hooks/useWaited';
import { cx } from '@lib/cx';

export interface LoadedProps {
  when: boolean;
  fallback: ReactNode;
  children: ReactNode;
  className?: string;
}

export const loadedFade = 'motion-safe:animate-fade';

export function Loaded({ when, fallback, children, className }: LoadedProps) {
  const waited = useWaited(when);
  if (!when) return fallback;
  return <div className={cx(waited && loadedFade, className)}>{children}</div>;
}
