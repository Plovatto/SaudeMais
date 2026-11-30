import type { ReactNode } from 'react';
import {
  LuArmchair,
  LuCalendarClock,
  LuCalendarX,
  LuCircleCheck,
  LuCircleCheckBig,
  LuCircleX,
  LuHourglass,
  LuStethoscope,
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

export type VisitStateKey = 'arrived' | 'in_progress';

type ShownKey = Exclude<StatusKey | VisitStateKey, 'pending' | 'awaiting'>;

const statuses: Record<ShownKey, Omit<StatusDisplay, 'label'>> = {
  confirmed: { tone: 'success', icon: <LuCircleCheck /> },
  arrived: { tone: 'warning', icon: <LuArmchair /> },
  in_progress: { tone: 'accent', icon: <LuStethoscope /> },
  completed: { tone: 'info', icon: <LuCircleCheckBig /> },
  cancelled: { tone: 'danger', icon: <LuCircleX /> },
  no_show: { tone: 'neutral', icon: <LuUserX /> },
  expired: { tone: 'neutral', icon: <LuCalendarX /> },
};

const patientLabels = { arrived: 'arrivedPatient', awaiting: 'awaitingPatient' } as const;

const labelOf = (key: Exclude<StatusKey | VisitStateKey, 'pending'>, viewer: Role) =>
  i18n.t(
    `common:bookingStatus.${viewer === 'patient' && (key === 'arrived' || key === 'awaiting') ? patientLabels[key] : key}`,
  );

export function statusDisplay(key: StatusKey | VisitStateKey, viewer: Role): StatusDisplay {
  if (key === 'awaiting') {
    return {
      label: labelOf(key, viewer),
      tone: viewer === 'patient' ? 'neutral' : 'warning',
      icon: <LuCalendarClock />,
    };
  }
  if (key === 'arrived' && viewer === 'patient')
    return { ...statuses[key], tone: 'neutral', label: labelOf(key, viewer) };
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

export const isMuted = (booking: Pick<PatientBooking, 'startsAt' | 'status'>) =>
  hasStarted(booking.startsAt) || booking.status === 'cancelled';

export interface VisitProgress {
  arrivedAt?: string | null;
  startedAt?: string | null;
}

export function statusKey(
  { status, startsAt, arrivedAt, startedAt }: { status: BookingStatus; startsAt: string } & VisitProgress,
  now = Date.now(),
): StatusKey | VisitStateKey {
  if (status !== 'confirmed') return status;
  if (startedAt) return 'in_progress';
  if (arrivedAt) return 'arrived';
  return hasStarted(startsAt, now) ? 'awaiting' : status;
}

export function bookingStatus(
  booking: { status: BookingStatus; startsAt: string } & VisitProgress,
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

export const bookingMeta = (booking: PatientBooking) =>
  [formatTime(booking.startsAt), bookingTitle(booking).kindLabel, booking.unit.name].join(' · ');
