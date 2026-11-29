import { apiFetch } from '@lib/api/api-fetch';
import type { components } from '@lib/api/schema';

type RateVisitRequest = components['schemas']['RateVisitRequest'];

export type RatingTag = NonNullable<RateVisitRequest['tags']>[number];

export type VisitRating = components['schemas']['VisitRating'];

export const RATING_TAGS = [
  'punctuality',
  'attention',
  'clarity',
  'facility',
  'booking_ease',
] as const satisfies readonly RatingTag[];

export const MAX_SCORE = 5;

export const rateVisit = (id: string, body: RateVisitRequest) =>
  apiFetch('post', '/api/patient/bookings/{id}/rating', { params: { id }, body });
