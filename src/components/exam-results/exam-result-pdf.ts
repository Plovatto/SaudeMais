import { apiDownload, PDF_TIMEOUT_MS } from '@lib/api/api-fetch';

export const examResultPdf = (bookingId: string, signal?: AbortSignal) =>
  apiDownload('/api/patient/exam-results/{bookingId}/pdf', {
    params: { bookingId },
    timeoutMs: PDF_TIMEOUT_MS,
    ...(signal && { signal }),
  });
