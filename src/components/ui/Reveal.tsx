import { useContext, useState, type ReactNode } from 'react';
import { usePresence } from '@hooks/usePresence';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { SwapHoldContext } from './swap-motion';

type Empty = null | undefined | false | '';

export interface RevealProps<T> {
  value: T | Empty;
  children: (value: T) => ReactNode;
  className?: string;
}

const isShown = <T,>(value: T | Empty): value is T =>
  value !== null && value !== undefined && value !== false && value !== '';

export function Reveal<T>({ value, children, className }: RevealProps<T>) {
  const held = useContext(SwapHoldContext);
  const [startedEmpty] = useState(() => !isShown(value));
  const open = isShown(value) && !(held && startedEmpty);
  const [settled, setSettled] = useState(() => held && open);
  if (settled && !open) setSettled(false);
  const [last, setLast] = useState(value);
  if (open && value !== last) setLast(value);
  const { mounted, leaving } = usePresence(open, MOTION_MS.base);
  const shown = open ? value : last;

  if (!mounted || !isShown(shown)) return null;
  return (
    <div
      data-cascade
      inert={leaving}
      data-leaving={leaving || undefined}
      className={cx(
        'grid animate-none! grid-rows-[1fr] transition-[grid-template-rows,opacity,margin-top] duration-(--duration-base) ease-out',
        !settled && 'starting:-mt-(--reveal-gap) starting:grid-rows-[0fr] starting:opacity-0',
        'data-leaving:-mt-(--reveal-gap) data-leaving:grid-rows-[0fr] data-leaving:opacity-0',
        className,
      )}
    >
      <div data-cascade className="-mx-1.5 min-h-0 overflow-hidden px-1.5">
        {children(shown)}
      </div>
    </div>
  );
}
