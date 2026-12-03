import type { PushSubscriptionBody } from '@lib/api/push-api';

export type PushPermission = NotificationPermission | 'unsupported';

export type PushToggleState = 'hidden' | 'denied' | 'on' | 'off';

export const pushSupported = (): boolean =>
  import.meta.env.PROD && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const pushPermission = (): PushPermission =>
  pushSupported() ? Notification.permission : 'unsupported';

export function pushToggleState({
  supported,
  publicKey,
  permission,
  subscribed,
}: {
  supported: boolean;
  publicKey: string | null | undefined;
  permission: PushPermission;
  subscribed: boolean;
}): PushToggleState {
  if (!supported || !publicKey) return 'hidden';
  if (permission === 'denied') return 'denied';
  return subscribed && permission === 'granted' ? 'on' : 'off';
}

export function urlBase64ToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const padded = value + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export function serializeSubscription(subscription: PushSubscription): PushSubscriptionBody | null {
  const { endpoint, keys } = subscription.toJSON();
  const p256dh = keys?.['p256dh'];
  const auth = keys?.['auth'];
  if (!endpoint || !p256dh || !auth) return null;
  return { endpoint, keys: { p256dh, auth } };
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function unsubscribeLocalPush(): Promise<void> {
  try {
    await (await currentPushSubscription())?.unsubscribe();
  } catch {
    return;
  }
}

export function usesKey(subscription: PushSubscription, key: Uint8Array): boolean {
  const current = subscription.options.applicationServerKey;
  if (!current) return false;
  const bytes = new Uint8Array(current);
  return bytes.length === key.length && bytes.every((byte, index) => byte === key[index]);
}

export async function subscribeToPush(publicKey: string): Promise<PushSubscription> {
  const { pushManager } = await navigator.serviceWorker.ready;
  const applicationServerKey = urlBase64ToUint8Array(publicKey);
  const existing = await pushManager.getSubscription();
  if (existing && usesKey(existing, applicationServerKey)) return existing;
  await existing?.unsubscribe();
  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
}
