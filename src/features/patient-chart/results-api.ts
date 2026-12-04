import { apiFetch } from '@lib/api/api-fetch';
import { DEFAULT_PAGE_SIZE } from '@lib/api/page';

export const listPatientResults = (patientId: string, page: number, signal: AbortSignal) =>
  apiFetch('get', '/api/doctor/patients/{patientId}/exam-results', {
    params: { patientId },
    query: { page, pageSize: DEFAULT_PAGE_SIZE },
    signal,
  });
