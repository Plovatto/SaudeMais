import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { resolvePreferredLanguage } from '../lib/i18n/language';
import { appShellPath } from '../lib/pwa/app-shell';
import { setAppBadge } from '../lib/pwa/badge';
import { notificationClickUrl, notificationContent, parsePushPayload } from '../lib/pwa/push-payload';
import { isSkipWaiting, type ServiceWorkerMessage } from '../lib/pwa/sw-messages';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Parameters<typeof precacheAndRoute>[0] };

const NAVIGATION_TIMEOUT_MS = 4000;

const systemLanguage = () => resolvePreferredLanguage(null, self.navigator.languages);

const openWindows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

async function openOrNavigate(url: string): Promise<void> {
  const windows = await openWindows();
  const sameOrigin = windows.filter((client) => new URL(client.url).origin === self.location.origin);
  const open =
    sameOrigin.find((client) => client.focused) ??
    sameOrigin.find((client) => client.visibilityState === 'visible') ??
    sameOrigin[0];
  if (!open) {
    await self.clients.openWindow(url);
    return;
  }
  await open.focus();
  open.postMessage({ type: 'navigate', url } satisfies ServiceWorkerMessage);
}

async function broadcast(message: ServiceWorkerMessage): Promise<void> {
  for (const client of await openWindows()) client.postMessage(message);
}

async function badgeUnlessVisible(): Promise<void> {
  const windows = await openWindows();
  if (!windows.some((client) => client.visibilityState === 'visible')) await setAppBadge();
}

async function showPush(event: PushEvent): Promise<void> {
  let raw: unknown;
  try {
    raw = event.data?.json();
  } catch {
    raw = undefined;
  }
  const { title, options } = notificationContent(parsePushPayload(raw), systemLanguage(), Date.now());
  await Promise.all([
    self.registration.showNotification(title, options),
    badgeUnlessVisible(),
    broadcast({ type: 'push-received' }),
  ]);
}

async function resubscribe(event: PushSubscriptionChangeEvent): Promise<void> {
  const options = event.oldSubscription?.options;
  if (options) {
    try {
      await self.registration.pushManager.subscribe(options);
    } catch {
      return;
    } finally {
      await broadcast({ type: 'push-subscription-changed' });
    }
  }
}

async function networkFirst(request: Request, pathname: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
  try {
    return await fetch(request, { signal: controller.signal });
  } catch (error) {
    const shell = await matchPrecache(appShellPath(pathname));
    if (shell) return shell;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

registerRoute(new NavigationRoute(({ request, url }) => networkFirst(request, url.pathname)));

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST, { directoryIndex: '', cleanURLs: false });

self.addEventListener('message', (event) => {
  if (event.origin !== self.location.origin) return;
  if (isSkipWaiting(event.data)) void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  event.waitUntil(showPush(event));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openOrNavigate(notificationClickUrl(event.notification.data, systemLanguage())));
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(resubscribe(event));
});
