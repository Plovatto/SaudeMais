import { parseServiceWorkerMessage, type ServiceWorkerMessage } from './sw-messages';

export function onServiceWorkerMessage(handler: (message: ServiceWorkerMessage) => void): () => void {
  const container = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
  if (!container) return () => undefined;
  const listener = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    const message = parseServiceWorkerMessage(event.data);
    if (message) handler(message);
  };
  container.addEventListener('message', listener);
  return () => container.removeEventListener('message', listener);
}
