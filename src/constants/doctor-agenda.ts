import type { DoctorAppointment } from '@lib/api/models';
import { addDays, addYears, civilDateInSaoPaulo, isDateWithin } from '@lib/date';
import { areas, PAGE_PARAM, TAB_PARAM } from './areas';
import { DEFAULT_PAGE_SIZE } from '@lib/api/page';

export const AGENDA_VIEWS = { week: 'agenda', list: 'consultas' } as const;

export const AGENDA_TABS = {
  all: 'todas',
  pending: 'a-confirmar',
  confirmed: 'confirmadas',
  awaiting: 'aguardando-registro',
  history: 'historico',
} as const;

export const AGENDA_STATUS_PARAM = 'situacao';

export const AGENDA_DAY_PARAM = 'dia';

export const AGENDA_SELECTED_PARAM = 'consulta';

export const agendaDayLimits = (today: string) => ({ min: addYears(today, -1), max: addDays(today, 365) });

export const ON_AGENDA: ReadonlySet<DoctorAppointment['status']> = new Set([
  'pending',
  'confirmed',
  'completed',
  'no_show',
]);

type AgendaSlug = (typeof AGENDA_TABS)[keyof typeof AGENDA_TABS];

const AGENDA_URL = `${areas.doctor.base}/agenda`;

export const doctorAgendaUrl = (slug?: AgendaSlug) =>
  slug ? `${AGENDA_URL}?${TAB_PARAM}=${AGENDA_VIEWS.list}&${AGENDA_STATUS_PARAM}=${slug}` : AGENDA_URL;

export const doctorAgendaVisitUrl = (startsAt: string, id: string) =>
  `${AGENDA_URL}?${AGENDA_DAY_PARAM}=${civilDateInSaoPaulo(new Date(startsAt))}&${AGENDA_SELECTED_PARAM}=${id}`;

export const isOnAgendaDays = (startsAt: string, today: string) =>
  isDateWithin(civilDateInSaoPaulo(new Date(startsAt)), agendaDayLimits(today));

export const doctorAgendaRecordUrl = (startsAt: string, id: string, position: number, today: string) =>
  isOnAgendaDays(startsAt, today)
    ? doctorAgendaVisitUrl(startsAt, id)
    : `${doctorAgendaUrl(AGENDA_TABS.awaiting)}&${PAGE_PARAM}=${Math.floor(position / DEFAULT_PAGE_SIZE) + 1}&${AGENDA_SELECTED_PARAM}=${id}`;

export const DOCTOR_INSIGHTS_PATH = `${areas.doctor.base}/indicadores`;
