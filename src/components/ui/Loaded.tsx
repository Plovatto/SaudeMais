import { useState, type ReactNode } from 'react';
import { cx } from '@lib/cx';

export interface LoadedProps {
  when: boolean;
  fallback: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Loaded({ when, fallback, children, className }: LoadedProps) {
  const [waited, setWaited] = useState(!when);
  if (!when && !waited) setWaited(true);
  if (!when) return fallback;
  return <div className={cx(waited && 'motion-safe:animate-fade', className)}>{children}</div>;
}
