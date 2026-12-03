import { deletePushSubscription, savePushSubscription } from '@lib/api/push-api';
import {
  currentPushSubscription,
  pushPermission,
  serializeSubscription,
  subscribeToPush,
  type PushPermission,
} from './push';

async function saveSubscription(subscription: PushSubscription): Promise<void> {
  const body = serializeSubscription(subscription);
  if (!body) throw new Error('The browser returned an incomplete push subscription');
  await savePushSubscription(body);
}

export async function syncPushSubscription(publicKey: string): Promise<void> {
  if (pushPermission() !== 'granted') return;
  await saveSubscription(await subscribeToPush(publicKey));
}

export async function removePushSubscription(
  subscription: PushSubscription,
  token?: string | null,
): Promise<void> {
  try {
    await deletePushSubscription(subscription.endpoint, token);
  } finally {
    await subscription.unsubscribe();
  }
}

export async function disablePush(): Promise<void> {
  const subscription = await currentPushSubscription();
  if (subscription) await removePushSubscription(subscription);
}

export async function enablePush(publicKey: string, permission: PushPermission): Promise<PushPermission> {
  if (permission !== 'granted') return permission;
  const subscription = await subscribeToPush(publicKey);
  try {
    await saveSubscription(subscription);
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
  return permission;
}
