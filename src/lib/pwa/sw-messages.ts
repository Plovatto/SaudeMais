export const SKIP_WAITING_MESSAGE = { type: 'SKIP_WAITING' } as const;

export type ServiceWorkerMessage =
  { type: 'push-received' } | { type: 'push-subscription-changed' } | { type: 'navigate'; url: string };

export const isSkipWaiting = (data: unknown): boolean =>
  typeof data === 'object' && data !== null && 'type' in data && data.type === SKIP_WAITING_MESSAGE.type;

export function parseServiceWorkerMessage(data: unknown): ServiceWorkerMessage | null {
  if (typeof data !== 'object' || data === null || !('type' in data)) return null;
  if (data.type === 'push-received' || data.type === 'push-subscription-changed') return { type: data.type };
  if (data.type === 'navigate' && 'url' in data && typeof data.url === 'string' && isLocalUrl(data.url)) {
    return { type: 'navigate', url: data.url };
  }
  return null;
}

export const isLocalUrl = (url: string) => url.startsWith('/') && !url.startsWith('//');
