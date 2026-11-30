import type { DoctorAppointment } from '@lib/api/models';
import { formatDuration, MINUTE_MS } from '@lib/date';
import { i18n } from '@lib/i18n';
import { VISIT_STEPS } from './decisions';

const isRecent = (from: string, now: Date) => now.getTime() - Date.parse(from) < MINUTE_MS;

export function visitTiming({ status, arrivedAt, startedAt }: DoctorAppointment, now: Date): string | null {
  if (status !== 'confirmed' || !arrivedAt) return null;
  if (startedAt) {
    return isRecent(startedAt, now)
      ? i18n.t('doctorAgenda:visit.justStarted')
      : i18n.t('doctorAgenda:visit.inProgressFor', { time: formatDuration(startedAt, now.toISOString()) });
  }
  return isRecent(arrivedAt, now)
    ? i18n.t('doctorAgenda:visit.justArrived')
    : i18n.t('doctorAgenda:visit.waitingFor', { time: formatDuration(arrivedAt, now.toISOString()) });
}

export const visitStepOf = (appointment: DoctorAppointment) =>
  VISIT_STEPS.find(({ flag }) => appointment.actions[flag]);
