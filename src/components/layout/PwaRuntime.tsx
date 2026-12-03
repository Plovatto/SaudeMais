import { useClearAppBadge } from '@hooks/useAppBadge';
import { usePushSync } from '@hooks/usePushSync';
import { useServiceWorkerMessages } from '@hooks/useServiceWorkerMessages';
import { useUpdatePrompt } from '@hooks/useUpdatePrompt';

export function PwaRuntime({ onNavigate }: { onNavigate: (url: string) => void }) {
  useUpdatePrompt();
  useServiceWorkerMessages(onNavigate);
  useClearAppBadge();
  usePushSync();
  return null;
}
