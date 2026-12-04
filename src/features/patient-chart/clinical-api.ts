import type { ClinicalSummary } from '@components/clinical-lists/clinical-lookup-api';
import type { ReportedListsApi } from '@components/clinical-lists/clinical-types';
import { apiFetch, type BodyOf, type ResponseOf } from '@lib/api/api-fetch';

const BASE = '/api/doctor/patients/{patientId}';

export type PendingExam = ClinicalSummary['pending']['examRequests'][number];
export type PendingFollowUp = ClinicalSummary['pending']['followUps'][number];
export type LastVisit = NonNullable<ClinicalSummary['lastVisit']>;
export type ProblemBody = BodyOf<'/api/doctor/patients/{patientId}/problems', 'post'>;
export type ProblemChanges = BodyOf<'/api/doctor/patients/{patientId}/problems/{id}', 'patch'>;
export type IcdPage = ResponseOf<'/api/icd-codes', 'get'>;

export function clinicalApi(patientId: string) {
  const entry = (id: string) => ({ params: { patientId, id } });
  const reported: ReportedListsApi = {
    addAllergy: (body) => apiFetch('post', `${BASE}/allergies`, { params: { patientId }, body }),
    updateAllergy: (id, body) => apiFetch('patch', `${BASE}/allergies/{id}`, { ...entry(id), body }),
    removeAllergy: (id) => apiFetch('delete', `${BASE}/allergies/{id}`, entry(id)),
    setAllergyStatus: (status) =>
      apiFetch('put', `${BASE}/allergy-status`, { params: { patientId }, body: { status } }),
    addMedication: (body) => apiFetch('post', `${BASE}/medications`, { params: { patientId }, body }),
    updateMedication: (id, body) => apiFetch('patch', `${BASE}/medications/{id}`, { ...entry(id), body }),
    removeMedication: (id) => apiFetch('delete', `${BASE}/medications/{id}`, entry(id)),
  };
  return {
    ...reported,
    confirmAllergy: (id: string) => apiFetch('post', `${BASE}/allergies/{id}/confirm`, entry(id)),
    confirmMedication: (id: string) => apiFetch('post', `${BASE}/medications/{id}/confirm`, entry(id)),
    addProblem: (body: ProblemBody) => apiFetch('post', `${BASE}/problems`, { params: { patientId }, body }),
    updateProblem: (id: string, body: ProblemChanges) =>
      apiFetch('patch', `${BASE}/problems/{id}`, { ...entry(id), body }),
    removeProblem: (id: string) => apiFetch('delete', `${BASE}/problems/{id}`, entry(id)),
  };
}

export type ClinicalApi = ReturnType<typeof clinicalApi>;
