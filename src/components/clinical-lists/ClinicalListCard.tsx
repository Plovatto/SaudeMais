import { useState, type ReactNode } from 'react';
import { CardFooter, ItemList, Pagination, SectionCard, Swap, type SectionCardProps } from '@components/ui';

export const CARD_PAGE_SIZE = 5;

export interface ClinicalListCardProps<T> extends SectionCardProps {
  items: readonly T[];
  keyOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  empty: string;
  pagesLabel: string;
  pageSize?: number;
  before?: ReactNode;
  after?: ReactNode;
}

export function ClinicalListCard<T>({
  items,
  keyOf,
  renderItem,
  empty,
  pagesLabel,
  pageSize = CARD_PAGE_SIZE,
  before,
  after,
  children,
  ...card
}: ClinicalListCardProps<T>) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, totalPages);
  const shown = items.slice((current - 1) * pageSize, current * pageSize);
  return (
    <SectionCard flush {...card}>
      {before}
      <Swap state={String(current)} sequential>
        <ItemList key={current} cascade items={shown} keyOf={keyOf} renderItem={renderItem} empty={empty} />
      </Swap>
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
