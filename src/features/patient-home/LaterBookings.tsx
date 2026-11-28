import { BookingRow } from '@components/bookings/BookingRow';
import { ListPlaceholder, SectionCard, SectionLink, staggerChildren, Swap } from '@components/ui';
import { bookingUrl, PATIENT_BOOKINGS_PATH } from '@constants/areas';
import { useWaited } from '@hooks/useWaited';
import type { PatientBooking } from '@lib/api/models';
import { cx } from '@lib/cx';

export interface LaterBookingsProps {
  items: PatientBooking[] | undefined;
  pending: boolean;
}

export function LaterBookings({ items, pending }: LaterBookingsProps) {
  const waited = useWaited(!pending);
  return (
    <SectionCard
      title="Depois disso"
      flush
      aria-busy={pending}
      action={<SectionLink to={PATIENT_BOOKINGS_PATH}>Ver todos</SectionLink>}
    >
      <Swap state={items?.length ? 'list' : pending ? 'loading' : items ? 'empty' : 'error'}>
        {items?.length ? (
          <ul className={cx('divide-border divide-y', waited && staggerChildren('row'))}>
            {items.map((booking) => (
              <li key={booking.id}>
                <BookingRow booking={booking} to={bookingUrl(booking.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <ListPlaceholder
            pending={pending}
            message={items ? 'Nada mais agendado.' : 'Não foi possível carregar os agendamentos.'}
          />
        )}
      </Swap>
    </SectionCard>
  );
}
