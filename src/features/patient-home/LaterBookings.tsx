import { useTranslation } from 'react-i18next';
import { LuCalendarDays } from 'react-icons/lu';
import { BookingRow } from '@components/bookings/BookingRow';
import { ListPlaceholder, SectionCard, SectionLink, Swap } from '@components/ui';
import { bookingUrl, PATIENT_BOOKINGS_PATH } from '@constants/areas';
import { HOME_ROWS } from '@constants/preview';
import type { PatientBooking } from '@lib/api/models';

export interface LaterBookingsProps {
  items: PatientBooking[] | undefined;
  pending: boolean;
}

const BOOKING_ROW_HEIGHT = 89;

export function LaterBookings({ items, pending }: LaterBookingsProps) {
  const { t } = useTranslation(['patientHome', 'common']);
  return (
    <SectionCard
      title={t('later.title')}
      flush
      floor={HOME_ROWS.patient.later * BOOKING_ROW_HEIGHT}
      aria-busy={pending}
      action={<SectionLink to={PATIENT_BOOKINGS_PATH}>{t('common:actions.seeAll')}</SectionLink>}
    >
      <Swap state={items?.length ? 'list' : pending ? 'loading' : items ? 'empty' : 'error'}>
        {items?.length ? (
          <ul data-cascade className="divide-border divide-y">
            {items.slice(0, HOME_ROWS.patient.later).map((booking) => (
              <li key={booking.id}>
                <BookingRow booking={booking} to={bookingUrl(booking.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <ListPlaceholder
            pending={pending}
            message={items ? t('later.empty') : t('later.error')}
            icon={<LuCalendarDays />}
          />
        )}
      </Swap>
    </SectionCard>
  );
}
