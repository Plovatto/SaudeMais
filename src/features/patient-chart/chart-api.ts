import { ApiError } from '@lib/api/api-error';
import { apiFetch, type ResponseOf } from '@lib/api/api-fetch';

export type PatientSummary = ResponseOf<'/api/doctor/patients/{patientId}/summary', 'get'>;

export type TimelinePage = ResponseOf<'/api/doctor/patients/{patientId}/timeline', 'get'>;

export type TimelineEntry = TimelinePage['items'][number];

export type EntryOf<T extends TimelineEntry['type']> = Extract<TimelineEntry, { type: T }>;

export const TIMELINE_PAGE_SIZE = 10;

const DENIED = new Set(['FORBIDDEN_NO_LINK', 'VALIDATION_ERROR']);

export const isDenied = (error: unknown) => error instanceof ApiError && DENIED.has(error.code);

export const fetchPatientSummary = (patientId: string, signal: AbortSignal) =>
  apiFetch('get', '/api/doctor/patients/{patientId}/summary', { params: { patientId }, signal });

export const fetchPatientTimeline = (patientId: string, cursor: string | undefined, signal: AbortSignal) =>
  apiFetch('get', '/api/doctor/patients/{patientId}/timeline', {
    params: { patientId },
    query: { limit: TIMELINE_PAGE_SIZE, ...(cursor && { cursor }) },
    signal,
  });
