import { apiFetch, type BodyOf, type ResponseOf } from './api-fetch';

export type Policy = ResponseOf<'/api/admin/policy', 'get'>;

export const policyApi = {
  get: (signal: AbortSignal) => apiFetch('get', '/api/admin/policy', { signal }),
  update: (body: BodyOf<'/api/admin/policy', 'put'>) => apiFetch('put', '/api/admin/policy', { body }),
};

export const catalogApi = {
  specialties: (signal: AbortSignal) => apiFetch('get', '/api/specialties', { signal }),
  units: (examTypeId: string | undefined, signal: AbortSignal) =>
    apiFetch('get', '/api/units', { query: examTypeId ? { examTypeId } : {}, signal }),
  examTypes: (signal: AbortSignal) => apiFetch('get', '/api/exam-types', { signal }),
};
