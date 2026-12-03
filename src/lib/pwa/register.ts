import { useSyncExternalStore } from 'react';
import { Workbox } from 'workbox-window';
import { createStore } from '@lib/store';
import { scheduleUpdateChecks } from './update-checks';

const updateReady = createStore(false);

let workbox: Workbox | undefined;
let applying = false;
let activated = false;

export const useUpdateReady = (): boolean =>
  useSyncExternalStore(updateReady.subscribe, updateReady.get, () => false);

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || workbox || !('serviceWorker' in navigator)) return;
  const instance = new Workbox(`${import.meta.env.BASE_URL}sw.js`);
  workbox = instance;
  instance.addEventListener('waiting', () => updateReady.set(true));
  instance.addEventListener('controlling', ({ isUpdate }) => {
    if (!isUpdate) return;
    if (applying) {
      location.reload();
      return;
    }
    activated = true;
    updateReady.set(true);
  });
  instance
    .register()
    .then((registration) => {
      if (registration) scheduleUpdateChecks(() => void registration.update());
    })
    .catch(() => undefined);
}

export function applyUpdate(): void {
  if (activated) {
    location.reload();
    return;
  }
  applying = true;
  workbox?.messageSkipWaiting();
}
