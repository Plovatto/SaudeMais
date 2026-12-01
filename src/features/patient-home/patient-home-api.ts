import { queryOptions } from '@tanstack/react-query';
import { HOME_ROWS } from '@constants/preview';
import { apiFetch, type ResponseOf } from '@lib/api/api-fetch';
import { queryKeys } from '@lib/query-keys';

export type PatientHome = ResponseOf<'/api/patient/home', 'get'>;

export type ResultSummary = ResponseOf<'/api/patient/exam-results', 'get'>['items'][number];

export type CarePlan = ResponseOf<'/api/patient/care-plan', 'get'>;

export { patientHomeQuery } from '@lib/api/home-api';

const firstUpcoming = (status: 'confirmed' | 'pending') =>
  queryOptions({
    queryKey: queryKeys.patient.bookings({ scope: 'upcoming', status, page: 1, pageSize: 1 }),
    queryFn: ({ signal }) =>
      apiFetch('get', '/api/patient/bookings', {
        query: { scope: 'upcoming', status, page: 1, pageSize: 1 },
        signal,
      }),
  });

export const nextConfirmedQuery = firstUpcoming('confirmed');

export const pendingBookingsQuery = firstUpcoming('pending');

export const recentResultsQuery = queryOptions({
  queryKey: queryKeys.patient.examResults({ page: 1, pageSize: HOME_ROWS.patient.results }),
  queryFn: ({ signal }) =>
    apiFetch('get', '/api/patient/exam-results', {
      query: { page: 1, pageSize: HOME_ROWS.patient.results },
      signal,
    }),
});

export const carePlanQuery = queryOptions({
  queryKey: queryKeys.patient.carePlan,
  queryFn: ({ signal }) => apiFetch('get', '/api/patient/care-plan', { signal }),
});
