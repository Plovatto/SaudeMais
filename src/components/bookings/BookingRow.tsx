import type { ReactNode } from 'react';
import { StatusChip } from '@components/ui';
import type { PatientBooking } from '@lib/api/models';
import { formatShortDay } from '@lib/date';
import { bookingStatus, bookingTitle, isMuted, visitMeta } from './booking-display';
import { VisitRow, type VisitRowTarget } from './VisitRow';

type BookingRowProps = { booking: PatientBooking; selected?: boolean; trailing?: ReactNode } & VisitRowTarget;

export function BookingRow({ booking, trailing, ...row }: BookingRowProps) {
  const status = bookingStatus(booking, 'patient');
  const { title, kindLabel } = bookingTitle(booking);
  return (
    <VisitRow
      {...row}
      startsAt={booking.startsAt}
      muted={isMuted(booking)}
      title={
        <>
          <span className="sr-only">{formatShortDay(booking.startsAt)}, </span>
          {title}
        </>
      }
      meta={visitMeta(booking.startsAt, kindLabel, booking.unit.name)}
      trailing={
        trailing ?? (
          <StatusChip tone={status.tone} className="shrink-0">
            {status.label}
          </StatusChip>
        )
      }
    />
  );
}
