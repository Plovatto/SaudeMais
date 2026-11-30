import type { SoftTone } from '@components/ui/styles';
import type { BodyOf, ResponseOf } from '@lib/api/api-fetch';

export type PatientHealth = ResponseOf<'/api/patient/health', 'get'>;
export type Allergy = PatientHealth['allergies']['items'][number];
export type AllergyState = PatientHealth['allergies']['state'];
export type Medication = PatientHealth['medications'][number];
export type Problem = PatientHealth['problems'][number];
export type IcdCode = Problem['icd'];
export type AllergyBody = BodyOf<'/api/patient/health/allergies', 'post'>;
export type AllergyChanges = BodyOf<'/api/patient/health/allergies/{id}', 'patch'>;
export type MedicationBody = BodyOf<'/api/patient/health/medications', 'post'>;
export type MedicationChanges = BodyOf<'/api/patient/health/medications/{id}', 'patch'>;
export type AllergyStatus = BodyOf<'/api/patient/health/allergy-status', 'put'>['status'];

export interface ReportedListsApi {
  addAllergy: (body: AllergyBody) => Promise<Allergy>;
  updateAllergy: (id: string, body: AllergyChanges) => Promise<Allergy>;
  removeAllergy: (id: string) => Promise<unknown>;
  setAllergyStatus: (status: AllergyStatus) => Promise<{ state: AllergyState }>;
  addMedication: (body: MedicationBody) => Promise<Medication>;
  updateMedication: (id: string, body: MedicationChanges) => Promise<Medication>;
  removeMedication: (id: string) => Promise<unknown>;
}

export const SEVERITY_TONE: Record<Allergy['severity'], SoftTone> = {
  severe: 'danger',
  moderate: 'warning',
  mild: 'neutral',
};
