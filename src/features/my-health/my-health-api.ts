import type { ReportedListsApi } from '@components/clinical-lists/clinical-types';
import { apiFetch } from '@lib/api/api-fetch';

const BASE = '/api/patient/health';

export const fetchMyHealth = (signal: AbortSignal) => apiFetch('get', BASE, { signal });

export const myHealthApi: ReportedListsApi = {
  addAllergy: (body) => apiFetch('post', `${BASE}/allergies`, { body }),
  updateAllergy: (id, body) => apiFetch('patch', `${BASE}/allergies/{id}`, { params: { id }, body }),
  removeAllergy: (id) => apiFetch('delete', `${BASE}/allergies/{id}`, { params: { id } }),
  setAllergyStatus: (status) => apiFetch('put', `${BASE}/allergy-status`, { body: { status } }),
  addMedication: (body) => apiFetch('post', `${BASE}/medications`, { body }),
  updateMedication: (id, body) => apiFetch('patch', `${BASE}/medications/{id}`, { params: { id }, body }),
  removeMedication: (id) => apiFetch('delete', `${BASE}/medications/{id}`, { params: { id } }),
};
