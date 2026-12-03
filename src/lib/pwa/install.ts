import { useSyncExternalStore } from 'react';
import { createStore } from '@lib/store';
import { isIosSafariUserAgent } from '@lib/user-agent';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallMode = 'prompt' | 'guide' | 'hidden';

const deferred = createStore<InstallPromptEvent | null>(null);

export function captureInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred.set(event as InstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => deferred.set(null));
}

export function isStandalone(): boolean {
  const displayMode = typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;
  return displayMode || ('standalone' in navigator && navigator.standalone === true);
}

export function installMode({
  standalone,
  canPrompt,
  iosSafari,
}: {
  standalone: boolean;
  canPrompt: boolean;
  iosSafari: boolean;
}): InstallMode {
  if (standalone) return 'hidden';
  if (canPrompt) return 'prompt';
  return iosSafari ? 'guide' : 'hidden';
}

const currentMode = (): InstallMode =>
  installMode({
    standalone: isStandalone(),
    canPrompt: deferred.get() !== null,
    iosSafari: isIosSafariUserAgent(navigator.userAgent, navigator.maxTouchPoints),
  });

export const useInstallMode = (): InstallMode =>
  useSyncExternalStore(deferred.subscribe, currentMode, () => 'hidden');

export async function promptInstall(): Promise<void> {
  const event = deferred.get();
  if (!event) return;
  deferred.set(null);
  await event.prompt();
  await event.userChoice;
}
