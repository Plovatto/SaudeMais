import type { ReactNode } from 'react';
import { AnimatedList } from './AnimatedList';
import { ListMessage } from './ListRow';
import { Reveal } from './Reveal';

export interface ItemListProps<T> {
  items: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  empty: string;
  cascade?: boolean;
}

export function ItemList<T>({ items, keyOf, renderItem, empty, cascade = false }: ItemListProps<T>) {
  return (
    <>
      <AnimatedList
        items={items}
        getKey={keyOf}
        renderItem={renderItem}
        cascade={cascade}
        className="divide-border divide-y"
      />
      <Reveal value={items.length === 0 ? empty : null}>
        {(message) => <ListMessage>{message}</ListMessage>}
      </Reveal>
    </>
  );
}
