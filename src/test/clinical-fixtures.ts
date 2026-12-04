import type { Allergy, Medication, PatientHealth, Problem } from '@components/clinical-lists/clinical-types';
import type { ClinicalSummary } from '@components/clinical-lists/clinical-lookup-api';

const DOCTOR = { id: 'd1', fullName: 'Dr. Carlos Mendes' };
const PATIENT = { id: 'p1', fullName: 'Andreia Soares' };
const STAMP = '2026-11-10T13:00:00.000Z';

export const allergy = (overrides: Partial<Allergy> = {}): Allergy => ({
  id: 'al1',
  substance: 'Dipirona',
  category: 'medication',
  severity: 'severe',
  reaction: 'Urticária',
  source: 'doctor',
  recordedBy: DOCTOR,
  confirmedBy: DOCTOR,
  confirmedAt: STAMP,
  createdAt: STAMP,
  updatedAt: STAMP,
  ...overrides,
});

export const reportedAllergy = (overrides: Partial<Allergy> = {}): Allergy =>
  allergy({
    id: 'al2',
    substance: 'Camarão',
    category: 'food',
    severity: 'moderate',
    reaction: null,
    source: 'patient',
    recordedBy: PATIENT,
    confirmedBy: null,
    confirmedAt: null,
    ...overrides,
  });

export const medication = (overrides: Partial<Medication> = {}): Medication => ({
  id: 'm1',
  name: 'Losartana',
  dose: '50 mg',
  instructions: '1 comprimido pela manhã',
  startedOn: '2025-06-01',
  status: 'in_use',
  stoppedOn: null,
  endsOn: null,
  source: 'doctor',
  recordedBy: DOCTOR,
  confirmedBy: DOCTOR,
  confirmedAt: STAMP,
  createdAt: STAMP,
  updatedAt: STAMP,
  ...overrides,
});

export const icdCode = (code = 'I10', name = 'Hipertensão essencial (primária)') => ({
  id: `icd-${code}`,
  system: 'ICD-10' as const,
  version: 'DATASUS-2008',
  code,
  name,
});

export const problem = (overrides: Partial<Problem> = {}): Problem => ({
  id: 'pr1',
  icd: icdCode(),
  clinicalStatus: 'active',
  resolvedOn: null,
  verification: 'confirmed',
  onsetOn: '2025-03-10',
  recordedBy: DOCTOR,
  originAppointmentId: null,
  createdAt: STAMP,
  updatedAt: STAMP,
  ...overrides,
});

export const clinicalSummary = (overrides: Partial<ClinicalSummary> = {}): ClinicalSummary => ({
  allergies: { state: 'has_allergies', items: [allergy(), reportedAllergy()] },
  problems: {
    confirmed: [problem()],
    hypotheses: [
      problem({
        id: 'pr2',
        icd: icdCode('E11.9', 'Diabetes mellitus não-insulino-dependente - sem complicações'),
        verification: 'hypothesis',
        onsetOn: null,
      }),
    ],
  },
  medications: [medication()],
  pending: {
    examRequests: [
      {
        id: 'er1',
        appointmentId: 'a1',
        examType: { id: 't1', name: 'Hemograma', kind: 'lab' },
        doctor: DOCTOR,
        requestedAt: STAMP,
        status: 'requested',
        note: null,
      },
    ],
    followUps: [
      {
        id: 'f1',
        doctor: DOCTOR,
        specialty: { id: 's1', name: 'Cardiologia' },
        dueOn: '2026-11-15',
        overdue: true,
        note: null,
      },
    ],
  },
  lastVisit: {
    appointmentId: 'a1',
    startsAt: STAMP,
    doctor: DOCTOR,
    specialty: { id: 's1', name: 'Cardiologia' },
    own: false,
    note: {
      chiefComplaint: 'Dor no peito',
      findings: null,
      assessment: null,
      plan: 'Observar',
      patientInstructions: null,
    },
    noteHidden: false,
  },
  ...overrides,
});

export const emptySummary = (): ClinicalSummary =>
  clinicalSummary({
    allergies: { state: 'unknown', items: [] },
    problems: { confirmed: [], hypotheses: [] },
    medications: [],
    pending: { examRequests: [], followUps: [] },
    lastVisit: null,
  });

export const patientHealth = (overrides: Partial<PatientHealth> = {}): PatientHealth => ({
  allergies: { state: 'has_allergies', items: [allergy(), reportedAllergy()] },
  problems: [problem()],
  medications: [
    medication(),
    medication({
      id: 'm2',
      name: 'Vitamina D',
      dose: null,
      instructions: null,
      startedOn: null,
      source: 'patient',
      recordedBy: PATIENT,
      confirmedBy: null,
      confirmedAt: null,
    }),
  ],
  ...overrides,
});
