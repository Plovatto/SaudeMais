import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { bookingStatus, hasStarted } from '@components/bookings/booking-display';
import { AnimatedList, ListRow, StatusChip } from '@components/ui';
import { groupHeader, overline } from '@components/ui/styles';
import { visitTypeLabels } from '@constants/visit-types';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';
import { formatTime } from '@lib/date';
import { groupConsecutive } from '@lib/group';
import { visitTiming } from './visit-progress';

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
  step?: ReactNode;
}

export function AgendaRow({
  appointment,
  now,
  selected = false,
  opensDialog = true,
  onView,
  step,
}: AgendaRowProps) {
  const status = bookingStatus(appointment, 'doctor', now.getTime());
  const timing = visitTiming(appointment, now);
  const row = (
    <ListRow
      onClick={() => onView(appointment)}
      aria-haspopup={opensDialog ? 'dialog' : undefined}
      selected={selected}
      leading={
        <span
          aria-hidden
          className={cx(
            'w-[52px] shrink-0 self-start text-[0.9375rem]/[1.2rem] font-bold tracking-[-0.01em] tabular-nums',
            hasStarted(appointment.startsAt, now.getTime()) ? 'text-text-secondary' : 'text-text',
          )}
        >
          {formatTime(appointment.startsAt)}
        </span>
      }
      title={appointment.patient.fullName}
      meta={
        <>
          <time dateTime={appointment.startsAt} className="sr-only">
            {formatTime(appointment.startsAt)} ·{' '}
          </time>
          {visitTypeLabels[appointment.visitType]}
          {timing && <span className="text-text-secondary block">{timing}</span>}
        </>
      }
      trailingBelow
      trailing={
        <span className="flex flex-wrap items-center gap-1.5">
          {appointment.attendanceConfirmedAt && !appointment.arrivedAt && (
            <AttendanceBadge confirmedAt={appointment.attendanceConfirmedAt} compact />
          )}
          <StatusChip tone={status.tone}>{status.label}</StatusChip>
        </span>
      }
    />
  );
  if (!step) return row;
  return (
    <div className={cx('flex flex-col pb-3', selected && 'bg-role-soft/60')}>
      {row}
      <div className="ps-[82px] pe-4 lg:ps-[86px] lg:pe-5">{step}</div>
    </div>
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
