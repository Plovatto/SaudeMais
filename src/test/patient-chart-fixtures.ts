import type {
  ChartExam,
  ChartExamPage,
  Encounter,
  EncounterOf,
  EncounterPage,
  PatientSummary,
} from '@features/patient-chart/chart-api';
import type { DoctorInsights } from '@features/doctor-agenda/insights-api';
import { clinicalSummary } from './clinical-fixtures';
import type { ApiRoute } from './render-app';

export const CHART_PATIENT = '0190c2a0-0000-7000-8000-0000000000aa';

export const summaryPath = (patientId = CHART_PATIENT) => `/api/doctor/patients/${patientId}/summary`;

export const encountersPath = (patientId = CHART_PATIENT) => `/api/doctor/patients/${patientId}/encounters`;

export const examsPath = (patientId = CHART_PATIENT) => `/api/doctor/patients/${patientId}/exams`;

export const INSIGHTS = '/api/doctor/insights';

export const clinicalSummaryPath = (patientId = CHART_PATIENT) =>
  `/api/doctor/patients/${patientId}/clinical-summary`;

export const patientSummary = (overrides: Partial<PatientSummary> = {}): PatientSummary => ({
  patient: {
    id: CHART_PATIENT,
    fullName: 'Andreia Soares',
    age: 35,
    sex: 'female',
    cpf: '***.982.247-**',
    phone: '+5511987654321',
    email: 'andreia@email.com',
  },
  counts: { completed: 4, noShow: 1, upcoming: 1, awaitingRecord: 0 },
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

export const appointmentEncounter = (
  id: string,
  at: string,
  overrides: Partial<EncounterOf<'appointment'>> = {},
): EncounterOf<'appointment'> => ({
  kind: 'appointment',
  id,
  at,
  status: 'completed',
  visitType: 'routine',
  specialty: { id: 's1', name: 'Cardiologia' },
  doctor: { id: 'd1', fullName: 'Dr. Carlos Mendes' },
  own: false,
  attendanceConfirmedAt: null,
  cancellation: null,
  restricted: false,
  note: null,
  examRequests: [],
  followUp: null,
  documents: [],
  metrics: null,
  ...overrides,
});

const hemograma = { id: 't1', name: 'Hemograma', kind: 'lab' as const };
const unit = { id: 'u1', name: 'Unidade Central' };

export const encounters: Encounter[] = [
  appointmentEncounter('a1', '2026-11-25T13:00:00.000Z', {
    status: 'confirmed',
    own: true,
    attendanceConfirmedAt: '2026-11-24T10:00:00.000Z',
  }),
  {
    kind: 'exam',
    id: 'e1',
    at: '2026-11-18T12:00:00.000Z',
    status: 'completed',
    examType: hemograma,
    unit,
    result: { version: 1, amended: false, receivedAt: '2026-11-20T12:00:00.000Z' },
  },
  appointmentEncounter('a2', '2026-11-10T13:00:00.000Z', {
    doctor: { id: 'd2', fullName: 'Dra. Helena Prado' },
    note: {
      chiefComplaint: 'Dor no peito ao subir escadas',
      findings: null,
      plan: 'Pedir hemograma e retorno em 40 dias',
      assessment: null,
      patientInstructions: 'Caminhar 30 minutos por dia',
      edited: false,
      updatedAt: '2026-11-10T13:40:00.000Z',
    },
    examRequests: [
      { id: 'q1', examType: hemograma, note: 'Jejum de 8 horas', status: 'scheduled', fulfilledExamId: 'e1' },
    ],
    followUp: {
      specialty: { id: 's1', name: 'Cardiologia' },
      dueOn: '2026-12-20',
      note: 'Trazer os exames',
      status: 'requested',
      fulfilledAppointmentId: null,
    },
    documents: [{ id: 'doc1', kind: 'certificate', issuedAt: '2026-11-10T13:45:00.000Z', revoked: false }],
    metrics: { systolic: 121, diastolic: 79, weightKg: 72.4, recordedAt: '2026-11-10T13:20:00.000Z' },
  }),
  appointmentEncounter('a3', '2026-10-05T13:00:00.000Z', {
    status: 'cancelled',
    own: true,
    cancellation: {
      byRole: 'doctor',
      reason: 'Agenda bloqueada',
      late: false,
      cancelledAt: '2026-10-01T10:00:00.000Z',
    },
  }),
  appointmentEncounter('a4', '2026-10-01T13:00:00.000Z', { restricted: true }),
];

export const encounterPage = (items = encounters, nextCursor: string | null = null): EncounterPage => ({
  items,
  nextCursor,
});

const requestBy = { appointmentId: 'a2', doctor: { id: 'd2', fullName: 'Dra. Helena Prado' }, own: false };

export const chartExams: ChartExam[] = [
  {
    id: 'q2',
    at: '2026-11-22T13:30:00.000Z',
    progress: 'requested',
    examType: { id: 't2', name: 'Glicemia', kind: 'lab' },
    request: { ...requestBy, own: true, note: 'Jejum de 8 horas' },
    booking: null,
    result: null,
  },
  {
    id: 'q1',
    at: '2026-11-10T13:41:00.000Z',
    progress: 'resulted',
    examType: hemograma,
    request: { ...requestBy, note: null },
    booking: { id: 'e1', startsAt: '2026-11-18T12:00:00.000Z', status: 'completed', unit },
    result: { version: 2, amended: true, receivedAt: '2026-11-20T12:00:00.000Z' },
  },
  {
    id: 'e2',
    at: '2026-11-05T12:00:00.000Z',
    progress: 'scheduled',
    examType: { id: 't3', name: 'Raio-X de tórax', kind: 'imaging' },
    request: null,
    booking: { id: 'e2', startsAt: '2026-11-05T12:00:00.000Z', status: 'confirmed', unit },
    result: null,
  },
];

export const examPage = (items = chartExams, nextCursor: string | null = null): ChartExamPage => ({
  items,
  nextCursor,
});

export const chartRoutes = ({
  summary = () => ({ status: 200, body: patientSummary() }),
  encounters: encounterRoute = () => ({ status: 200, body: encounterPage() }),
  exams = () => ({ status: 200, body: examPage() }),
  clinical = () => ({ status: 200, body: clinicalSummary() }),
}: { summary?: ApiRoute; encounters?: ApiRoute; exams?: ApiRoute; clinical?: ApiRoute } = {}): Record<
  string,
  ApiRoute
> => ({
  [summaryPath()]: summary,
  [encountersPath()]: encounterRoute,
  [examsPath()]: exams,
  [clinicalSummaryPath()]: clinical,
});

const totals = (overrides: Partial<DoctorInsights['current']> = {}): DoctorInsights['current'] => ({
  total: 20,
  completed: 16,
  noShow: 2,
  awaitingRecord: 1,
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
    awaitingRecord: 0,
    cancelled: 0,
    booked: 1,
    offered: 2,
    medianConfirmHours: index % 4 === 0 ? null : index,
    newPatients: index % 2,
    returningPatients: 1,
  })),
});
