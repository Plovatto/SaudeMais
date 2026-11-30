import { areas } from './areas';

export const RESULTS_WINDOW_DAYS = 30;

export const CHART_WINDOW_DAYS = 30;

export const EXAMS_TAB = 'exames';

export interface ResultsLinkState {
  patientName: string;
  morph?: string;
}

export const patientMorph = (source: string, appointmentId: string) => `patient-${source}-${appointmentId}`;

export const patientChartUrl = (id: string, tab?: typeof EXAMS_TAB) =>
  `${areas.doctor.base}/pacientes/${id}${tab ? `/${tab}` : ''}`;

export const EXAM_VIEW_PARAM = 'vista';

export const EXAM_VIEWS = ['pedidos', 'resultados'] as const;

const patientLink =
  (tab?: typeof EXAMS_TAB, search = '') =>
  ({ id, fullName }: { id: string; fullName: string }, morph?: string) => ({
    to: `${patientChartUrl(id, tab)}${search}`,
    state: { patientName: fullName, ...(morph && { morph }) } satisfies ResultsLinkState,
  });

export const resultsLink = patientLink(EXAMS_TAB, `?${EXAM_VIEW_PARAM}=${EXAM_VIEWS[1]}`);

export const chartLink = patientLink();
