import { useTranslation } from 'react-i18next';
import { FilterBar } from '@components/ui';
import { NO_FILTERS, statusOptions, typeOptions, type BookingFilters } from './booking-filters';
import type { BookingListParams } from './bookings-api';

export interface BookingsFilterProps {
  scope: BookingListParams['scope'];
  filters: BookingFilters;
  onApply: (filters: BookingFilters) => void;
}

export function BookingsFilter({ scope, filters, onApply }: BookingsFilterProps) {
  const { t } = useTranslation('bookings');
  return (
    <FilterBar
      onClear={() => onApply(NO_FILTERS)}
      filters={[
        {
          key: 'tipo',
          label: t('filters.type'),
          options: typeOptions(),
          value: filters.tipo,
          onChange: (tipo) => onApply({ ...filters, tipo }),
        },
        {
          key: 'status',
          label: t('filters.status'),
          options: statusOptions(scope),
          value: filters.status,
          onChange: (status) => onApply({ ...filters, status }),
        },
      ]}
    />
  );
}
