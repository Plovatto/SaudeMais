import { ApiError } from '@lib/api/api-error';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

export const staleMessages = liveLabels({}, ['NOT_FOUND'] as const, () => i18n.t('bookings:stale.notFound'));

const STALE_STATUSES = new Set([404, 409]);

export const isStale = (error: unknown) => error instanceof ApiError && STALE_STATUSES.has(error.status);
