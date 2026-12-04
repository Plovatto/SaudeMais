import { apiFetch } from '@lib/api/api-fetch';

export const examResultApi = {
  get: (bookingId: string, signal: AbortSignal) =>
    apiFetch('get', '/api/patient/exam-results/{bookingId}', { params: { bookingId }, signal }),
};
