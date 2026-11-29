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

const statuses: Record<Exclude<StatusKey, 'pending'>, Omit<StatusDisplay, 'label'>> = {
  confirmed: { tone: 'success', icon: <LuCircleCheck /> },
  awaiting: { tone: 'info', icon: <LuCalendarClock /> },
  completed: { tone: 'info', icon: <LuCircleCheckBig /> },
  cancelled: { tone: 'danger', icon: <LuCircleX /> },
  no_show: { tone: 'neutral', icon: <LuUserX /> },
  expired: { tone: 'neutral', icon: <LuCalendarX /> },
};

export function statusDisplay(key: StatusKey, viewer: Role): StatusDisplay {
  if (key !== 'pending') return { ...statuses[key], label: i18n.t(`common:bookingStatus.${key}`) };
  return {
    label: i18n.t(
      viewer === 'doctor' ? 'common:bookingStatus.pendingDoctor' : 'common:bookingStatus.pending',
    ),
    tone: 'warning',
    icon: <LuHourglass />,
  };
}

export const hasStarted = (startsAt: string, now = Date.now()) => new Date(startsAt).getTime() <= now;

export const isMuted = (booking: Pick<PatientBooking, 'startsAt' | 'status'>) =>
  hasStarted(booking.startsAt) || booking.status === 'cancelled';

export function bookingStatus(
  { status, startsAt }: { status: BookingStatus; startsAt: string },
  viewer: Role,
  now = Date.now(),
): StatusDisplay {
  return statusDisplay(status === 'confirmed' && hasStarted(startsAt, now) ? 'awaiting' : status, viewer);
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

export const bookingMeta = (booking: PatientBooking) =>
  [formatTime(booking.startsAt), bookingTitle(booking).kindLabel, booking.unit.name].join(' · ');
