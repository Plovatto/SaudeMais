import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { apiDownload, apiFetch, PDF_TIMEOUT_MS, type BodyOf, type ResponseOf } from '@lib/api/api-fetch';
import type { Page } from '@lib/api/page';
import type { components } from '@lib/api/schema';
import { queryKeys } from '@lib/query-keys';

export type ClinicalDocument = components['schemas']['ClinicalDocument'];
export type DocumentKind = ClinicalDocument['kind'];
export type DocumentSignature = ClinicalDocument['signature'];
export type SignatureCheck = DocumentVerification['signature'];

export const SIGNATURE_POLL_MS = 15_000;

const pollWhilePending = (query: { state: { data?: Page<ClinicalDocument> | undefined } }) =>
  query.state.data?.items.some(({ signature }) => signature.status === 'pending') ? SIGNATURE_POLL_MS : false;

export const isWithheld = (document: ClinicalDocument) =>
  document.kind === 'prescription' &&
  document.content.type === 'special_control' &&
  document.signature.status === 'pending';
export type IssueDocumentBody = BodyOf<'/api/doctor/appointments/{id}/documents', 'post'>;
export type DocumentVerification = ResponseOf<'/api/documents/verify/{code}', 'get'>;

export const DOCUMENTS_PAGE_SIZE = 10;

export const documentsApi = {
  issue: (appointmentId: string, body: IssueDocumentBody) =>
    apiFetch('post', '/api/doctor/appointments/{id}/documents', { params: { id: appointmentId }, body }),
  revoke: (id: string, reason: string) =>
    apiFetch('post', '/api/doctor/documents/{id}/revoke', { params: { id }, body: { reason } }),
  doctorPdf: (id: string, signal?: AbortSignal) =>
    apiDownload('/api/doctor/documents/{id}/pdf', {
      params: { id },
      timeoutMs: PDF_TIMEOUT_MS,
      ...(signal && { signal }),
    }),
  patientPdf: (id: string, signal?: AbortSignal) =>
    apiDownload('/api/patient/documents/{id}/pdf', {
      params: { id },
      timeoutMs: PDF_TIMEOUT_MS,
      ...(signal && { signal }),
    }),
  verify: (code: string, signal?: AbortSignal) =>
    apiFetch('get', '/api/documents/verify/{code}', { params: { code }, ...(signal && { signal }) }),
};

export const appointmentDocumentsQuery = (appointmentId: string, page: number) =>
  queryOptions({
    queryKey: queryKeys.documents.appointment(appointmentId, page),
    queryFn: ({ signal }) =>
      apiFetch('get', '/api/doctor/appointments/{id}/documents', {
        params: { id: appointmentId },
        query: { page, pageSize: DOCUMENTS_PAGE_SIZE },
        signal,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: pollWhilePending,
  });

export const bookingDocumentsQuery = (bookingId: string, page: number) =>
  queryOptions({
    queryKey: queryKeys.documents.booking(bookingId, page),
    queryFn: ({ signal }) =>
      apiFetch('get', '/api/patient/documents', {
        query: { bookingId, page, pageSize: DOCUMENTS_PAGE_SIZE },
        signal,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: pollWhilePending,
  });
