import { useState } from 'react';
import { LuSlidersHorizontal } from 'react-icons/lu';
import { useTranslation } from 'react-i18next';
import { Button, CountBadge, Dialog, RadioChips } from '@components/ui';
import { activeCount, NO_FILTERS, statusOptions, typeOptions, type BookingFilters } from './booking-filters';
import type { BookingListParams } from './bookings-api';

export interface BookingsFilterProps {
  scope: BookingListParams['scope'];
  filters: BookingFilters;
  onApply: (filters: BookingFilters) => void;
}

export function BookingsFilter({ scope, filters, onApply }: BookingsFilterProps) {
  const { t } = useTranslation('bookings');
  const [draft, setDraft] = useState<BookingFilters | null>(null);
  const count = activeCount(filters);
  const apply = (next: BookingFilters) => {
    onApply(next);
    setDraft(null);
  };

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        aria-haspopup="dialog"
        aria-label={count > 0 ? t('filters.ariaActive', { count }) : t('filters.ariaAll')}
        onClick={() => setDraft(filters)}
        icon={<LuSlidersHorizontal />}
        className="mb-1.5 shrink-0"
      >
        {t('filters.button')}
        {count > 0 && (
          <CountBadge inline className="bg-role-strong text-on-role">
            {count}
          </CountBadge>
        )}
      </Button>
      <Dialog
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={t('filters.title')}
        placement="drawer"
      >
        {draft && (
          <div className="flex flex-col gap-5">
            <RadioChips
              legend={t('filters.type')}
              options={typeOptions()}
              value={draft.tipo}
              onValueChange={(tipo) => setDraft({ ...draft, tipo })}
            />
            <RadioChips
              legend={t('filters.status')}
              options={statusOptions(scope)}
              value={draft.status}
              onValueChange={(status) => setDraft({ ...draft, status })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => apply(NO_FILTERS)}>
                {t('filters.clear')}
              </Button>
              <Button onClick={() => apply(draft)}>{t('filters.apply')}</Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
