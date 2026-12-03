import { useContext, useRef, type ReactNode } from 'react';
import { useFlip } from '@hooks/useFlip';
import { usePresenceList, type PresenceState } from '@hooks/usePresenceList';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { stagger } from './stagger';
import { SwapCascadeContext } from './swap-motion';

export interface AnimatedListProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T, state: PresenceState) => ReactNode;
  appear?: boolean;
  cascade?: boolean;
  as?: 'ul' | 'ol' | 'tbody';
  className?: string;
  itemClassName?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

const entrances: Record<PresenceState, string> = {
  idle: '',
  entering: 'motion-safe:animate-row-in',
  leaving: 'motion-safe:animate-row-out pointer-events-none',
};

export function AnimatedList<T>({
  items,
  getKey,
  renderItem,
  appear = true,
  cascade = false,
  as: Tag = 'ul',
  className,
  itemClassName,
  'aria-label': label,
  'aria-labelledby': labelledBy,
}: AnimatedListProps<T>) {
  const cascaded = useContext(SwapCascadeContext) || cascade;
  const ref = useRef<HTMLUListElement & HTMLOListElement & HTMLTableSectionElement>(null);
  const entries = usePresenceList(items, getKey, MOTION_MS.baseExit);
  useFlip(ref, entries.map((entry) => `${entry.key}:${entry.state}`).join());
  const Item = Tag === 'tbody' ? 'tr' : 'li';

  return (
    <Tag
      ref={ref}
      data-cascade={cascaded || undefined}
      aria-label={label}
      aria-labelledby={labelledBy}
      className={className}
    >
      {entries.map((entry, index) => (
        <Item
          key={entry.key}
          data-flip
          inert={entry.state === 'leaving'}
          className={cx(
            entry.state === 'idle' ? appear && !cascaded && stagger(index, 'row') : entrances[entry.state],
            itemClassName,
          )}
        >
          {renderItem(entry.item, entry.state)}
        </Item>
      ))}
    </Tag>
  );
}
