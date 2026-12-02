import { apiFetch, type BodyOf, type ResponseOf } from '@lib/api/api-fetch';
import type { Page } from '@lib/api/page';
import { changedOnly, type DirtyFlags } from './dirty-values';

export const PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export type Specialty = ResponseOf<'/api/admin/specialties/{id}', 'patch'>;
export type Unit = ResponseOf<'/api/admin/units/{id}', 'patch'>;
export type ExamType = ResponseOf<'/api/admin/exam-types/{id}', 'patch'>;
export type ExamOffer = ResponseOf<'/api/admin/units/{id}/exam-offers', 'get'>[number];
export type Policy = ResponseOf<'/api/admin/policy', 'get'>;
export type Announcement = ResponseOf<'/api/admin/announcements', 'get'>['items'][number];
export type AnnouncementStatus = Announcement['status'];
export type IntegrationClient = ResponseOf<'/api/admin/integration-clients', 'get'>['items'][number];

type WithActive<Body> = Body & { isActive: boolean };

interface CatalogCalls<Item, Values> {
  list: (query: { page: number; pageSize: number }, signal: AbortSignal) => Promise<Page<Item>>;
  create: (values: Values) => Promise<Item>;
  update: (id: string, values: Partial<Values>) => Promise<Item>;
}

function catalogResource<Item, Values extends { translations?: unknown }>(calls: CatalogCalls<Item, Values>) {
  return {
    list: (page: number, signal: AbortSignal, pageSize = PAGE_SIZE) => calls.list({ page, pageSize }, signal),
    save: (id: string | null, values: Values, dirty: DirtyFlags) =>
      id === null ? calls.create(values) : calls.update(id, changedOnly(values, dirty)),
  };
}

export const specialtiesApi = catalogResource({
  list: (query, signal) => apiFetch('get', '/api/admin/specialties', { query, signal }),
  create: ({ isActive: _isActive, ...body }: WithActive<BodyOf<'/api/admin/specialties', 'post'>>) =>
    apiFetch('post', '/api/admin/specialties', { body }),
  update: (id, body) => apiFetch('patch', '/api/admin/specialties/{id}', { params: { id }, body }),
});
export const unitsApi = catalogResource({
  list: (query, signal) => apiFetch('get', '/api/admin/units', { query, signal }),
  create: ({ isActive: _isActive, ...body }: WithActive<BodyOf<'/api/admin/units', 'post'>>) =>
    apiFetch('post', '/api/admin/units', { body }),
  update: (id, body) => apiFetch('patch', '/api/admin/units/{id}', { params: { id }, body }),
});
export const examTypesApi = catalogResource({
  list: (query, signal) => apiFetch('get', '/api/admin/exam-types', { query, signal }),
  create: ({ isActive: _isActive, ...body }: WithActive<BodyOf<'/api/admin/exam-types', 'post'>>) =>
    apiFetch('post', '/api/admin/exam-types', { body }),
  update: (id, body) => apiFetch('patch', '/api/admin/exam-types/{id}', { params: { id }, body }),
});

export const offersApi = {
  list: (unitId: string, signal: AbortSignal) =>
    apiFetch('get', '/api/admin/units/{id}/exam-offers', { params: { id: unitId }, signal }),
  save: (
    unitId: string,
    examTypeId: string,
    body: BodyOf<'/api/admin/units/{id}/exam-offers/{examTypeId}', 'put'>,
  ) =>
    apiFetch('put', '/api/admin/units/{id}/exam-offers/{examTypeId}', {
      params: { id: unitId, examTypeId },
      body,
    }),
};

export const policyApi = {
  get: (signal: AbortSignal) => apiFetch('get', '/api/admin/policy', { signal }),
  update: (body: BodyOf<'/api/admin/policy', 'put'>) => apiFetch('put', '/api/admin/policy', { body }),
};

export const integrationsApi = {
  list: (page: number, signal: AbortSignal) =>
    apiFetch('get', '/api/admin/integration-clients', { query: { page, pageSize: PAGE_SIZE }, signal }),
  create: (body: BodyOf<'/api/admin/integration-clients', 'post'>) =>
    apiFetch('post', '/api/admin/integration-clients', { body }),
  revoke: (id: string) => apiFetch('post', '/api/admin/integration-clients/{id}/revoke', { params: { id } }),
};

export const announcementsApi = {
  list: (page: number, status: AnnouncementStatus | undefined, signal: AbortSignal) =>
    apiFetch('get', '/api/admin/announcements', { query: { page, pageSize: PAGE_SIZE, status }, signal }),
  create: (body: BodyOf<'/api/admin/announcements', 'post'>) =>
    apiFetch('post', '/api/admin/announcements', { body }),
  update: (id: string, body: BodyOf<'/api/admin/announcements/{id}', 'patch'>) =>
    apiFetch('patch', '/api/admin/announcements/{id}', { params: { id }, body }),
  remove: (id: string) => apiFetch('delete', '/api/admin/announcements/{id}', { params: { id } }),
  reach: (body: BodyOf<'/api/admin/announcements/reach', 'post'>, signal: AbortSignal) =>
    apiFetch('post', '/api/admin/announcements/reach', { body, signal }),
};

export const translationsApi = {
  suggest: (body: BodyOf<'/api/admin/translations/suggest', 'post'>, signal: AbortSignal) =>
    apiFetch('post', '/api/admin/translations/suggest', { body, signal }),
};

const CLOSURES = '/api/admin/unit-closures';
const HOLIDAYS = '/api/admin/unit-closures/holidays';

export type Closure = ResponseOf<typeof CLOSURES, 'get'>['items'][number];
export type ClosureWhen = 'upcoming' | 'past';
export type ClosureBody = BodyOf<typeof CLOSURES, 'post'>;
export type ClosureDraft = Pick<ClosureBody, 'unitIds' | 'startsOn' | 'endsOn'>;
export type ClosureImpact = ResponseOf<`${typeof CLOSURES}/impact`, 'post'>;
export type AffectedBooking = ClosureImpact['items'][number];
export type Holiday = ResponseOf<typeof HOLIDAYS, 'get'>['items'][number];

export const closuresApi = {
  list: (page: number, when: ClosureWhen, signal: AbortSignal) =>
    apiFetch('get', CLOSURES, { query: { page, pageSize: PAGE_SIZE, when }, signal }),
  impact: (draft: ClosureDraft, signal: AbortSignal) =>
    apiFetch('post', `${CLOSURES}/impact`, { body: { ...draft, page: 1, pageSize: PAGE_SIZE }, signal }),
  create: (body: ClosureBody) => apiFetch('post', CLOSURES, { body }),
  remove: (id: string) => apiFetch('delete', `${CLOSURES}/{id}`, { params: { id } }),
  holidays: (year: number, signal: AbortSignal) => apiFetch('get', HOLIDAYS, { query: { year }, signal }),
  importHolidays: (body: BodyOf<typeof HOLIDAYS, 'post'>) => apiFetch('post', HOLIDAYS, { body }),
};
