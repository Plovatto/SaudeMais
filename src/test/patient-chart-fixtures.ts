import type { EntryOf, PatientSummary, TimelineEntry, TimelinePage } from '@features/patient-chart/chart-api';
import type { DoctorInsights } from '@features/doctor-agenda/insights-api';
import { clinicalSummary } from './clinical-fixtures';
import type { ApiRoute } from './render-app';

export const CHART_PATIENT = '0190c2a0-0000-7000-8000-0000000000aa';

export const summaryPath = (patientId = CHART_PATIENT) => `/api/doctor/patients/${patientId}/summary`;

export const timelinePath = (patientId = CHART_PATIENT) => `/api/doctor/patients/${patientId}/timeline`;

export const INSIGHTS = '/api/doctor/insights';

export const clinicalSummaryPath = (patientId = CHART_PATIENT) =>
  `/api/doctor/patients/${patientId}/clinical-summary`;

export const patientSummary = (overrides: Partial<PatientSummary> = {}): PatientSummary => ({
  patient: {
    id: CHART_PATIENT,
    fullName: 'Andreia Soares',
    age: 35,
    phone: '+5511987654321',
    email: 'andreia@email.com',
  },
  counts: { completed: 4, noShow: 1, upcoming: 1 },
  metrics: {
    bloodPressure: { systolic: 121, diastolic: 79, recordedAt: '2026-11-10T13:20:00.000Z' },
    weight: { kg: 72.4, recordedAt: '2026-11-10T13:20:00.000Z' },
  },
  series: {
    bloodPressure: [
      { systolic: 130, diastolic: 85, recordedAt: '2026-10-01T13:20:00.000Z' },
      { systolic: 121, diastolic: 79, recordedAt: '2026-11-10T13:20:00.000Z' },
    ],
    weight: [
      { kg: 74.5, recordedAt: '2026-10-01T13:20:00.000Z' },
      { kg: 72.4, recordedAt: '2026-11-10T13:20:00.000Z' },
    ],
  },
  ...overrides,
});

export const appointmentEntry = (
  id: string,
  at: string,
  overrides: Partial<EntryOf<'appointment'>> = {},
): EntryOf<'appointment'> => ({
  type: 'appointment',
  id,
  at,
  status: 'completed',
  visitType: 'routine',
  specialty: { id: 's1', name: 'Cardiologia' },
  doctor: { id: 'd1', fullName: 'Dr. Carlos Mendes' },
  own: false,
  attendanceConfirmedAt: null,
  cancellation: null,
  ...overrides,
});

export const timelineEntries: TimelineEntry[] = [
  appointmentEntry('a1', '2026-11-25T13:00:00.000Z', {
    status: 'confirmed',
    own: true,
    attendanceConfirmedAt: '2026-11-24T10:00:00.000Z',
  }),
  {
    type: 'result',
    id: 'r1.0000000001',
    at: '2026-11-20T12:00:00.000Z',
    examId: 'e1',
    examType: { id: 't1', name: 'Hemograma', kind: 'lab' },
    version: 1,
    amended: false,
  },
  {
    type: 'exam',
    id: 'e1',
    at: '2026-11-18T12:00:00.000Z',
    status: 'completed',
    examType: { id: 't1', name: 'Hemograma', kind: 'lab' },
    unit: { id: 'u1', name: 'Unidade Central' },
    hasResult: true,
  },
  {
    type: 'metric',
    id: 'a2',
    at: '2026-11-10T13:20:00.000Z',
    appointmentId: 'a2',
    systolic: 121,
    diastolic: 79,
    weightKg: 72.4,
  },
  appointmentEntry('a3', '2026-10-05T13:00:00.000Z', {
    status: 'cancelled',
    own: true,
    cancellation: {
      byRole: 'doctor',
      reason: 'Agenda bloqueada',
      late: false,
      cancelledAt: '2026-10-01T10:00:00.000Z',
    },
  }),
];

const author = { appointmentId: 'a2', doctor: { id: 'd2', fullName: 'Dra. Helena Prado' }, own: false };

export const careRecordEntries: TimelineEntry[] = [
  {
    type: 'follow_up',
    id: 'a2',
    at: '2026-11-10T13:42:00.000Z',
    ...author,
    own: true,
    specialty: { id: 's1', name: 'Cardiologia' },
    dueOn: '2026-12-20',
    note: 'Trazer os exames',
    status: 'requested',
    fulfilledAppointmentId: null,
  },
  {
    type: 'exam_request',
    id: 'q1',
    at: '2026-11-10T13:41:00.000Z',
    ...author,
    examType: { id: 't1', name: 'Hemograma', kind: 'lab' },
    note: 'Jejum de 8 horas',
    status: 'scheduled',
    fulfilledExamId: 'e1',
  },
  {
    type: 'clinical_note',
    id: 'a2',
    at: '2026-11-10T13:40:00.000Z',
    ...author,
    specialty: { id: 's1', name: 'Cardiologia' },
    chiefComplaint: 'Dor no peito ao subir escadas',
    findings: null,
    plan: 'Pedir hemograma e retorno em 40 dias',
    patientInstructions: 'Caminhar 30 minutos por dia',
    updatedAt: '2026-11-10T13:40:00.000Z',
  },
];

export const timelinePage = (items = timelineEntries, nextCursor: string | null = null): TimelinePage => ({
  items,
  nextCursor,
});

export const chartRoutes = ({
  summary = () => ({ status: 200, body: patientSummary() }),
  timeline = () => ({ status: 200, body: timelinePage() }),
  clinical = () => ({ status: 200, body: clinicalSummary() }),
}: { summary?: ApiRoute; timeline?: ApiRoute; clinical?: ApiRoute } = {}): Record<string, ApiRoute> => ({
  [summaryPath()]: summary,
  [timelinePath()]: timeline,
  [clinicalSummaryPath()]: clinical,
});

const totals = (overrides: Partial<DoctorInsights['current']> = {}): DoctorInsights['current'] => ({
  total: 20,
  completed: 16,
  noShow: 2,
  cancelled: 2,
  cancelledByPatient: 1,
  cancelledByDoctor: 1,
  booked: 18,
  offered: 24,
  medianConfirmHours: 5.5,
  newPatients: 4,
  returningPatients: 10,
  noShowRate: 0.111,
  cancellationRate: 0.1,
  patientCancellationRate: 0.05,
  doctorCancellationRate: 0.05,
  occupancyRate: 0.75,
  ...overrides,
});

export const doctorInsights = (days = 30): DoctorInsights => ({
  period: { from: '2026-10-21', to: '2026-11-19', days },
  previousPeriod: { from: '2026-09-21', to: '2026-10-20' },
  current: totals(),
  previous: totals({ completed: 12, noShowRate: 0.2, occupancyRate: 0.5, medianConfirmHours: 11 }),
  series: Array.from({ length: days }, (_, index) => ({
    date: `2026-11-${String((index % 28) + 1).padStart(2, '0')}`,
    total: 1,
    completed: index % 3,
    noShow: index % 2,
    cancelled: 0,
    booked: 1,
    offered: 2,
    medianConfirmHours: index % 4 === 0 ? null : index,
    newPatients: index % 2,
    returningPatients: 1,
  })),
});
