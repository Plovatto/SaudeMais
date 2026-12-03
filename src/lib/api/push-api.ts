import { queryOptions } from '@tanstack/react-query';
import { queryKeys } from '@lib/query-keys';
import { apiFetch, type BodyOf } from './api-fetch';

export type PushSubscriptionBody = BodyOf<'/api/notifications/push/subscription', 'put'>;

export const pushConfigQuery = queryOptions({
  queryKey: queryKeys.push.config,
  queryFn: ({ signal }) => apiFetch('get', '/api/notifications/push/config', { signal }),
  select: ({ publicKey }) => publicKey,
  staleTime: Number.POSITIVE_INFINITY,
});

export const savePushSubscription = (body: PushSubscriptionBody) =>
  apiFetch('put', '/api/notifications/push/subscription', { body });

export const deletePushSubscription = (endpoint: string, token?: string | null) =>
  apiFetch('delete', '/api/notifications/push/subscription', {
    body: { endpoint },
    ...(token !== undefined && { token }),
  });
