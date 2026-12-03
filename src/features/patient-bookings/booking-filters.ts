import { statusDisplay, type StatusKey } from '@components/bookings/booking-display';
import type { PatientBooking } from '@lib/api/models';
import { i18n } from '@lib/i18n';
import type { BookingListParams } from './bookings-api';

type Scope = BookingListParams['scope'];

export type BookingFilters = { tipo: string; status: string };

export const NO_FILTERS: BookingFilters = { tipo: '', status: '' };

const allOption = () => ({ value: '', label: i18n.t('bookings:filters.all') });

const KINDS: Record<string, PatientBooking['kind']> = { consulta: 'appointment', exame: 'exam' };

export const typeOptions = () => [
  allOption(),
  { value: 'consulta', label: i18n.t('bookings:filters.kinds.appointment') },
  { value: 'exame', label: i18n.t('bookings:filters.kinds.exam') },
];

const STATUS_SLUGS: Record<StatusKey, string> = {
  pending: 'pendente',
  confirmed: 'confirmado',
  awaiting: 'aguardando-registro',
  completed: 'concluida',
  cancelled: 'cancelada',
  no_show: 'nao-compareceu',
  expired: 'nao-confirmada',
};

const STATUSES: Record<Scope, readonly StatusKey[]> = {
  upcoming: ['pending', 'confirmed'],
  past: ['awaiting', 'completed', 'cancelled', 'no_show', 'expired'],
};

const hasSlug = (slug: string) => (key: StatusKey) => STATUS_SLUGS[key] === slug;

export const statusOptions = (scope: Scope) => [
  allOption(),
  ...STATUSES[scope].map((key) => ({ value: STATUS_SLUGS[key], label: statusDisplay(key, 'patient').label })),
];

export function normalizeFilters(scope: Scope, { tipo, status }: BookingFilters): BookingFilters {
  return {
    tipo: Object.hasOwn(KINDS, tipo) ? tipo : '',
    status: STATUSES[scope].some(hasSlug(status)) ? status : '',
  };
}

export function filterQuery(scope: Scope, filters: BookingFilters) {
  const { tipo, status } = normalizeFilters(scope, filters);
  const key = STATUSES[scope].find(hasSlug(status));
  return {
    kind: KINDS[tipo],
    status: key === 'awaiting' ? 'confirmed' : key,
  };
}

const labelOf = (options: { value: string; label: string }[], value: string) =>
  value
    ? options.find((option) => option.value === value)?.label.toLocaleLowerCase(i18n.language)
    : undefined;

export function foundText(scope: Scope, filters: BookingFilters, count: number): string {
  const { tipo, status } = normalizeFilters(scope, filters);
  const kind = labelOf(typeOptions(), tipo);
  const state = labelOf(statusOptions(scope), status);
  if (kind && state) return i18n.t('bookings:page.foundKindStatus', { count, kind, status: state });
  if (kind) return i18n.t('bookings:page.foundKind', { count, kind });
  if (state) return i18n.t('bookings:page.foundStatus', { count, status: state });
  return i18n.t('bookings:page.found', { count });
}

export const activeCount = ({ tipo, status }: BookingFilters) => Number(tipo !== '') + Number(status !== '');
