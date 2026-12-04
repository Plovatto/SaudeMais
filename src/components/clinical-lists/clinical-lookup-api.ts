import { apiFetch, type ResponseOf } from '@lib/api/api-fetch';

export type ClinicalSummary = ResponseOf<'/api/doctor/patients/{patientId}/clinical-summary', 'get'>;

const ICD_SEARCH_PAGE = 8;

export const fetchClinicalSummary = (patientId: string, signal: AbortSignal) =>
  apiFetch('get', '/api/doctor/patients/{patientId}/clinical-summary', { params: { patientId }, signal });

export const searchIcdCodes = (search: string, signal: AbortSignal) =>
  apiFetch('get', '/api/icd-codes', { query: { search, pageSize: ICD_SEARCH_PAGE }, signal });
