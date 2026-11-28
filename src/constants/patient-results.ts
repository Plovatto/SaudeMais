import { areas } from './areas';

export const RESULTS_WINDOW_DAYS = 30;

export interface ResultsLinkState {
  patientName: string;
  morph?: string;
}

export const patientMorph = (source: string, appointmentId: string) => `patient-${source}-${appointmentId}`;

export const resultsLink = ({ id, fullName }: { id: string; fullName: string }, morph?: string) => ({
  to: `${areas.doctor.base}/pacientes/${id}/exames`,
  state: { patientName: fullName, ...(morph && { morph }) } satisfies ResultsLinkState,
});
