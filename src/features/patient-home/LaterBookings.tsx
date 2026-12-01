import { useTranslation } from 'react-i18next';
import { BookingRow } from '@components/bookings/BookingRow';
import { ListPlaceholder, SectionCard, SectionLink, staggerChildren, Swap } from '@components/ui';
import { bookingUrl, PATIENT_BOOKINGS_PATH } from '@constants/areas';
import { HOME_ROWS } from '@constants/preview';
import { useWaited } from '@hooks/useWaited';
import type { PatientBooking } from '@lib/api/models';
import { cx } from '@lib/cx';

export interface LaterBookingsProps {
  items: PatientBooking[] | undefined;
  pending: boolean;
}

export function LaterBookings({ items, pending }: LaterBookingsProps) {
  const { t } = useTranslation(['patientHome', 'common']);
  const waited = useWaited(!pending);
  return (
    <SectionCard
      title={t('later.title')}
      flush
      aria-busy={pending}
      action={<SectionLink to={PATIENT_BOOKINGS_PATH}>{t('common:actions.seeAll')}</SectionLink>}
    >
      <Swap state={items?.length ? 'list' : pending ? 'loading' : items ? 'empty' : 'error'}>
        {items?.length ? (
          <ul className={cx('divide-border divide-y', waited && staggerChildren('row'))}>
            {items.slice(0, HOME_ROWS.patient.later).map((booking) => (
              <li key={booking.id}>
                <BookingRow booking={booking} to={bookingUrl(booking.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <ListPlaceholder pending={pending} message={items ? t('later.empty') : t('later.error')} />
        )}
      </Swap>
    </SectionCard>
  );
}
