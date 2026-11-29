import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { bookingStatus, hasStarted } from '@components/bookings/booking-display';
import { DateTile } from '@components/bookings/DateTile';
import { AnimatedList, ListRow, StatusChip } from '@components/ui';
import { groupHeader, overline } from '@components/ui/styles';
import { visitTypeLabels } from '@constants/visit-types';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';
import { formatTime } from '@lib/date';
import { groupConsecutive } from '@lib/group';

type Entry =
  | { key: string; kind: 'now' }
  | { key: string; kind: 'header'; label: string }
  | { key: string; kind: 'row'; appointment: DoctorAppointment };

function NowLine({ now }: { now: Date }) {
  const { t } = useTranslation('doctorAgenda');
  return (
    <div className="text-danger-text after:bg-danger flex items-center gap-2.5 px-4 py-1 text-[0.6875rem] font-bold tracking-[0.05em] uppercase after:h-px after:flex-1 after:opacity-45 lg:px-5">
      {t('now', { time: formatTime(now.toISOString()) })}
    </div>
  );
}

export interface AgendaRowProps {
  appointment: DoctorAppointment;
  now: Date;
  selected?: boolean;
  opensDialog?: boolean;
  onView: (appointment: DoctorAppointment) => void;
}

export function AgendaRow({
  appointment,
  now,
  selected = false,
  opensDialog = true,
  onView,
}: AgendaRowProps) {
  const status = bookingStatus(appointment, 'doctor', now.getTime());
  return (
    <ListRow
      onClick={() => onView(appointment)}
      aria-haspopup={opensDialog ? 'dialog' : undefined}
      selected={selected}
      leading={
        <DateTile startsAt={appointment.startsAt} muted={hasStarted(appointment.startsAt, now.getTime())} />
      }
      title={appointment.patient.fullName}
      meta={
        <>
          <time dateTime={appointment.startsAt} className="text-text font-semibold">
            {formatTime(appointment.startsAt)}
          </time>{' '}
          · {visitTypeLabels[appointment.visitType]}
        </>
      }
      trailing={
        <span className="flex items-center gap-1.5">
          {appointment.attendanceConfirmedAt && (
            <AttendanceBadge confirmedAt={appointment.attendanceConfirmedAt} compact />
          )}
          <StatusChip tone={status.tone}>{status.label}</StatusChip>
        </span>
      }
    />
  );
}

export interface AgendaRowsProps {
  items: readonly DoctorAppointment[];
  now: Date;
  showNow: boolean;
  appear?: boolean;
  groupOf?: (appointment: DoctorAppointment) => string;
  row: (appointment: DoctorAppointment) => ReactNode;
}

export function AgendaRows({ items, now, showNow, appear = true, groupOf, row }: AgendaRowsProps) {
  const upcoming = items.findIndex(({ startsAt }) => new Date(startsAt) > now);
  const nowAt = showNow ? (upcoming === -1 ? items.length : upcoming) : -1;
  const groups = groupConsecutive(
    items.map((appointment, index) => ({ appointment, index })),
    ({ appointment }) => groupOf?.(appointment) ?? '',
  );
  const entries: Entry[] = [];
  groups.forEach(({ key, items: grouped }) =>
    grouped.forEach(({ appointment, index }, position) => {
      if (index === nowAt) entries.push({ key: 'now', kind: 'now' });
      if (position === 0 && key)
        entries.push({ key: `header:${appointment.id}`, kind: 'header', label: key });
      entries.push({ key: `row:${appointment.id}`, kind: 'row', appointment });
    }),
  );
  if (nowAt === items.length) entries.push({ key: 'now', kind: 'now' });
  return (
    <AnimatedList
      items={entries}
      appear={appear}
      getKey={(entry) => entry.key}
      className="divide-border divide-y"
      renderItem={(entry) =>
        entry.kind === 'now' ? (
          <NowLine now={now} />
        ) : entry.kind === 'header' ? (
          <div className={cx(groupHeader, overline)}>{entry.label}</div>
        ) : (
          <div className="@container">{row(entry.appointment)}</div>
        )
      }
    />
  );
}
