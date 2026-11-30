import { hasStarted } from '@components/bookings/booking-display';
import { CHART_WINDOW_DAYS, RESULTS_WINDOW_DAYS } from '@constants/patient-results';
import type { DoctorAppointment } from '@lib/api/models';
import { DAY_MS } from '@lib/date';
import { DECISIONS } from './decisions';

const REVIEWABLE: ReadonlySet<DoctorAppointment['status']> = new Set(['confirmed', 'completed']);

const WINDOW_MS = RESULTS_WINDOW_DAYS * DAY_MS;

const canReviewResults = ({ visitType, status, startsAt, startedAt }: DoctorAppointment, now = Date.now()) =>
  visitType === 'exam_review' &&
  REVIEWABLE.has(status) &&
  (hasStarted(startsAt, now) || startedAt !== null) &&
  now - new Date(startsAt).getTime() <= WINDOW_MS;

const CHART_WINDOW_MS = CHART_WINDOW_DAYS * DAY_MS;

export const canOpenChart = ({ status, startsAt }: DoctorAppointment, now = Date.now()) =>
  status === 'pending'
    ? !hasStarted(startsAt, now)
    : REVIEWABLE.has(status) && now - new Date(startsAt).getTime() <= CHART_WINDOW_MS;

export const availableActions = (appointment: DoctorAppointment) => {
  const decisions = DECISIONS.filter(({ flag }) => appointment.actions[flag]);
  const reviewable = canReviewResults(appointment);
  const chartable = canOpenChart(appointment);
  return {
    decisions,
    reviewable,
    chartable,
    any: decisions.length > 0 || appointment.actions.canCancel || reviewable || chartable,
  };
};
