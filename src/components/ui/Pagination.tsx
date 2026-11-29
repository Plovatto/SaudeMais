import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { paginationRange } from './pagination-range';
import { disabledState, hitArea } from './styles';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  label?: string;
  className?: string;
}

const pageTone = {
  current: 'bg-role-strong text-on-role shadow-button',
  idle: 'text-text-secondary can-hover:bg-surface-strong can-hover:text-text',
};

interface PageButtonProps extends ComponentProps<'button'> {
  variant: keyof typeof pageTone;
  target: number;
  unavailable?: boolean;
  onPageChange: (page: number) => void;
}

function PageButton({ variant, target, unavailable, onPageChange, ...props }: PageButtonProps) {
  return (
    <li>
      <button
        type="button"
        aria-disabled={unavailable || undefined}
        onClick={() => {
          if (!unavailable) onPageChange(target);
        }}
        className={cx(
          hitArea,
          disabledState,
          'rounded-field inline-flex size-8 items-center justify-center text-[0.8125rem] font-semibold tabular-nums transition-colors duration-(--duration-fast) aria-disabled:pointer-events-none aria-disabled:opacity-35',
          pageTone[variant],
        )}
        {...props}
      />
    </li>
  );
}

export function Pagination({ page, totalPages, onPageChange, label, className }: PaginationProps) {
  const { t } = useTranslation();
  if (totalPages < 1) return null;
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const arrows = [
    {
      label: t('pagination.previous'),
      icon: <LuChevronLeft aria-hidden className="size-4" />,
      target: current - 1,
    },
    {
      label: t('pagination.next'),
      icon: <LuChevronRight aria-hidden className="size-4" />,
      target: current + 1,
    },
  ] as const;
  const arrow = ({ label: arrowLabel, icon, target }: (typeof arrows)[number]) => (
    <PageButton
      key={arrowLabel}
      variant="idle"
      target={target}
      unavailable={target < 1 || target > totalPages}
      onPageChange={onPageChange}
      aria-label={arrowLabel}
    >
      {icon}
    </PageButton>
  );

  return (
    <nav aria-label={label ?? t('pagination.label')} className={className}>
      <ul className="flex items-center justify-end gap-1">
        {arrow(arrows[0])}
        {paginationRange(current, totalPages).map((entry, index) =>
          entry === 'gap' ? (
            <li key={`gap-${index}`} aria-hidden className="text-text-secondary px-1">
              …
            </li>
          ) : (
            <PageButton
              key={entry}
              variant={entry === current ? 'current' : 'idle'}
              target={entry}
              onPageChange={onPageChange}
              aria-label={t('pagination.page', { page: entry })}
              aria-current={entry === current ? 'page' : undefined}
            >
              {entry}
            </PageButton>
          ),
        )}
        {arrow(arrows[1])}
      </ul>
    </nav>
  );
}
