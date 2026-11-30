import { ApiError } from '@lib/api/api-error';
import { apiFetch, type ResponseOf } from '@lib/api/api-fetch';

export type PatientSummary = ResponseOf<'/api/doctor/patients/{patientId}/summary', 'get'>;

export type EncounterPage = ResponseOf<'/api/doctor/patients/{patientId}/encounters', 'get'>;

export type Encounter = EncounterPage['items'][number];

export type EncounterOf<K extends Encounter['kind']> = Extract<Encounter, { kind: K }>;

export type ChartExamPage = ResponseOf<'/api/doctor/patients/{patientId}/exams', 'get'>;

export type ChartExam = ChartExamPage['items'][number];

export const CHART_PAGE_SIZE = 10;

export const ENCOUNTER_FILTERS = ['all', 'mine', 'specialties'] as const;

export type EncounterFilter = (typeof ENCOUNTER_FILTERS)[number];

export const EXAM_FILTERS = ['all', 'requested', 'scheduled', 'resulted'] as const;

export type ExamFilter = (typeof EXAM_FILTERS)[number];

const DENIED = new Set(['FORBIDDEN_NO_LINK', 'VALIDATION_ERROR']);

export const isDenied = (error: unknown) => error instanceof ApiError && DENIED.has(error.code);

export const fetchPatientSummary = (patientId: string, signal: AbortSignal) =>
  apiFetch('get', '/api/doctor/patients/{patientId}/summary', { params: { patientId }, signal });

const pageQuery = (cursor: string | undefined) => ({ limit: CHART_PAGE_SIZE, ...(cursor && { cursor }) });

export const fetchPatientEncounters = (
  patientId: string,
  filter: EncounterFilter,
  cursor: string | undefined,
  signal: AbortSignal,
) =>
  apiFetch('get', '/api/doctor/patients/{patientId}/encounters', {
    params: { patientId },
    query: { ...pageQuery(cursor), filter },
    signal,
  });

export const fetchPatientExams = (
  patientId: string,
  status: ExamFilter,
  cursor: string | undefined,
  signal: AbortSignal,
) =>
  apiFetch('get', '/api/doctor/patients/{patientId}/exams', {
    params: { patientId },
    query: { ...pageQuery(cursor), status },
    signal,
  });
