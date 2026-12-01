import type { ReactNode } from 'react';
import {
  LuCalendarClock,
  LuCalendarX,
  LuCircleCheck,
  LuCircleCheckBig,
  LuCircleX,
  LuHourglass,
  LuUserX,
} from 'react-icons/lu';
import type { StatusChipProps } from '@components/ui';
import type { Role } from '@constants/areas';
import { visitTypeLabels } from '@constants/visit-types';
import type { PatientBooking } from '@lib/api/models';
import { formatTime } from '@lib/date';
import { i18n } from '@lib/i18n';

export interface StatusDisplay {
  label: string;
  tone: StatusChipProps['tone'];
  icon: ReactNode;
}

type BookingStatus = PatientBooking['status'];

export type StatusKey = BookingStatus | 'awaiting';

type ShownKey = Exclude<StatusKey, 'pending' | 'awaiting'>;

const statuses: Record<ShownKey, Omit<StatusDisplay, 'label'>> = {
  confirmed: { tone: 'success', icon: <LuCircleCheck /> },
  completed: { tone: 'info', icon: <LuCircleCheckBig /> },
  cancelled: { tone: 'danger', icon: <LuCircleX /> },
  no_show: { tone: 'neutral', icon: <LuUserX /> },
  expired: { tone: 'neutral', icon: <LuCalendarX /> },
};

const labelOf = (key: Exclude<StatusKey, 'pending'>, viewer: Role) =>
  i18n.t(`common:bookingStatus.${viewer === 'patient' && key === 'awaiting' ? 'awaitingPatient' : key}`);

export function statusDisplay(key: StatusKey, viewer: Role): StatusDisplay {
  if (key === 'awaiting') {
    return {
      label: labelOf(key, viewer),
      tone: viewer === 'patient' ? 'neutral' : 'warning',
      icon: <LuCalendarClock />,
    };
  }
  if (key !== 'pending') return { ...statuses[key], label: labelOf(key, viewer) };
  return {
    label: i18n.t(
      viewer === 'doctor' ? 'common:bookingStatus.pendingDoctor' : 'common:bookingStatus.pending',
    ),
    tone: 'warning',
    icon: <LuHourglass />,
  };
}

export const hasStarted = (startsAt: string, now = Date.now()) => new Date(startsAt).getTime() <= now;

export const isMuted = (booking: Pick<PatientBooking, 'startsAt' | 'status'>, now = Date.now()) =>
  hasStarted(booking.startsAt, now) || booking.status === 'cancelled';

export function statusKey(
  { status, startsAt }: { status: BookingStatus; startsAt: string },
  now = Date.now(),
): StatusKey {
  if (status !== 'confirmed') return status;
  return hasStarted(startsAt, now) ? 'awaiting' : status;
}

export function bookingStatus(
  booking: { status: BookingStatus; startsAt: string },
  viewer: Role,
  now = Date.now(),
): StatusDisplay {
  return statusDisplay(statusKey(booking, now), viewer);
}

export function bookingTitle({ kind, doctor, specialty, examType, visitType }: PatientBooking) {
  return kind === 'exam'
    ? {
        title: examType?.name ?? i18n.t('bookings:kind.exam'),
        subtitle: i18n.t('bookings:kind.exam'),
        kindLabel: i18n.t('bookings:kind.exam'),
      }
    : {
        title: doctor?.fullName ?? '',
        subtitle: [specialty?.name, visitType && visitTypeLabels[visitType]].filter(Boolean).join(' · '),
        kindLabel: visitType ? visitTypeLabels[visitType] : i18n.t('bookings:kind.appointment'),
      };
}

export const visitMeta = (startsAt: string, kindLabel: string, unitName: string) =>
  [formatTime(startsAt), kindLabel, unitName].join(' · ');
