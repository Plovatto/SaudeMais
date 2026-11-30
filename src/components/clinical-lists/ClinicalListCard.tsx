import { useState, type ReactNode } from 'react';
import { CardFooter, ItemList, Pagination, SectionCard, type SectionCardProps } from '@components/ui';

export const CARD_PAGE_SIZE = 10;

export interface ClinicalListCardProps<T> extends SectionCardProps {
  items: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  empty: string;
  pagesLabel: string;
  before?: ReactNode;
  after?: ReactNode;
}

export function ClinicalListCard<T>({
  items,
  keyOf,
  renderItem,
  empty,
  pagesLabel,
  before,
  after,
  children,
  ...card
}: ClinicalListCardProps<T>) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / CARD_PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const shown = items.slice((current - 1) * CARD_PAGE_SIZE, current * CARD_PAGE_SIZE);
  return (
    <SectionCard flush {...card}>
      {before}
      <ItemList items={shown} keyOf={keyOf} renderItem={renderItem} empty={empty} />
      {after}
      {totalPages > 1 && (
        <CardFooter>
          <Pagination label={pagesLabel} page={current} totalPages={totalPages} onPageChange={setPage} />
        </CardFooter>
      )}
      {children}
    </SectionCard>
  );
}
