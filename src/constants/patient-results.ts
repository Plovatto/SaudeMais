import { areas } from './areas';

export const RESULTS_WINDOW_DAYS = 30;

export const CHART_WINDOW_DAYS = 30;

export const EXAMS_TAB = 'exames';

export const VISITS_TAB = 'atendimentos';

export type ChartSegment = typeof EXAMS_TAB | typeof VISITS_TAB;

export interface ResultsLinkState {
  patientName: string;
  morph?: string;
}

export const patientMorph = (source: string, appointmentId: string) => `patient-${source}-${appointmentId}`;

export const patientChartUrl = (id: string, tab?: ChartSegment) =>
  `${areas.doctor.base}/pacientes/${id}${tab ? `/${tab}` : ''}`;

const patientLink =
  (tab?: ChartSegment) =>
  ({ id, fullName }: { id: string; fullName: string }, morph?: string) => ({
    to: patientChartUrl(id, tab),
    state: { patientName: fullName, ...(morph && { morph }) } satisfies ResultsLinkState,
  });

export const resultsLink = patientLink(EXAMS_TAB);

export const chartLink = patientLink();
