import type { ReactNode } from 'react';
import { AnimatedList, ListMessage } from '@components/ui';

export interface ItemListProps<T> {
  items: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  empty: string;
}

export function ItemList<T>({ items, keyOf, renderItem, empty }: ItemListProps<T>) {
  if (items.length === 0) return <ListMessage>{empty}</ListMessage>;
  return (
    <AnimatedList items={items} getKey={keyOf} renderItem={renderItem} className="divide-border divide-y" />
  );
}
