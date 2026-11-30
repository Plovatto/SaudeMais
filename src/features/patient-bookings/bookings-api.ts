import { queryOptions } from '@tanstack/react-query';
import { apiFetch } from '@lib/api/api-fetch';
import { ApiError } from '@lib/api/api-error';
import type { PatientBooking } from '@lib/api/models';
import { queryKeys } from '@lib/query-keys';

const PAGE_SIZE = 10;

const ratingStateOf = ({
  rating,
  canRate,
  rateUntil,
}: Pick<PatientBooking, 'rating' | 'canRate' | 'rateUntil'>) => ({
  rating,
  canRate,
  rateUntil,
});

export interface BookingListParams {
  scope: 'upcoming' | 'past';
  page: number;
  kind?: PatientBooking['kind'] | undefined;
  status?: PatientBooking['status'] | undefined;
}

export const listBookings = ({ scope, page, kind, status }: BookingListParams, signal: AbortSignal) =>
  apiFetch('get', '/api/patient/bookings', {
    query: { scope, page, pageSize: PAGE_SIZE, kind, status },
    signal,
  });

const appointmentDetail = (id: string, signal: AbortSignal) =>
  apiFetch('get', '/api/appointments/{id}', { params: { id }, signal });

export const instructionsQuery = (id: string) =>
  queryOptions({
    queryKey: queryKeys.patient.booking('appointment', id),
    queryFn: ({ signal }) => appointmentDetail(id, signal),
    select: (appointment) => appointment.patientInstructions,
  });

async function getAppointment(id: string, signal: AbortSignal): Promise<PatientBooking> {
  const appointment = await appointmentDetail(id, signal);
  if (!appointment.patientActions) throw new ApiError(404, 'NOT_FOUND', '');
  return {
    id: appointment.id,
    kind: 'appointment',
    status: appointment.status,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
    notes: appointment.notes,
    visitType: appointment.visitType,
    doctor: appointment.doctor,
    specialty: appointment.specialty,
    examType: null,
    publicCode: null,
    hasResult: false,
    unit: appointment.unit,
    attendanceConfirmedAt: appointment.attendanceConfirmedAt,
    arrivedAt: appointment.arrivedAt,
    startedAt: appointment.startedAt,
    cancellation: appointment.cancellation,
    actions: appointment.patientActions,
    ...ratingStateOf(appointment),
  };
}

async function getExamBooking(id: string, signal: AbortSignal): Promise<PatientBooking> {
  const exam = await apiFetch('get', '/api/exam-bookings/{id}', { params: { id }, signal });
  return {
    id: exam.id,
    kind: 'exam',
    status: exam.status,
    startsAt: exam.startsAt,
    endsAt: exam.endsAt,
    notes: exam.notes,
    visitType: null,
    doctor: null,
    specialty: null,
    examType: { id: exam.examType.id, name: exam.examType.name },
    publicCode: exam.publicCode,
    hasResult: exam.hasResult,
    unit: exam.unit,
    attendanceConfirmedAt: exam.attendanceConfirmedAt,
    arrivedAt: null,
    startedAt: null,
    cancellation: exam.cancellation,
    actions: exam.actions,
    ...ratingStateOf(exam),
  };
}

export async function getBooking(id: string, signal: AbortSignal): Promise<PatientBooking> {
  try {
    return await getAppointment(id, signal);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }
  return getExamBooking(id, signal);
}
