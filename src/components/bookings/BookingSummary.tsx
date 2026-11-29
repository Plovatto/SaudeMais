import { RowText } from '@components/ui';
import type { PatientBooking } from '@lib/api/models';
import { whenText } from '@lib/date';
import { bookingTitle } from './booking-display';
import { DateTile } from './DateTile';

export function BookingSummary({ booking }: { booking: PatientBooking }) {
  return (
    <div className="border-border bg-surface-muted rounded-tile flex items-center gap-3 border p-3 text-start">
      <DateTile startsAt={booking.startsAt} />
      <RowText
        title={bookingTitle(booking).title}
        meta={`${whenText(booking.startsAt)} · ${booking.unit.name}`}
        titleClassName="truncate"
        metaClassName="tabular-nums"
      />
    </div>
  );
}
