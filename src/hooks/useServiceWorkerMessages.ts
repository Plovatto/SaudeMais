import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import { invalidateNotifications } from '@lib/api/notifications-api';
import { onServiceWorkerMessage } from '@lib/pwa/messages';

export function useServiceWorkerMessages(onNavigate: (url: string) => void): void {
  const queryClient = useQueryClient();
  const navigate = useEffectEvent(onNavigate);

  useEffect(
    () =>
      onServiceWorkerMessage((message) => {
        if (message.type === 'push-received') void invalidateNotifications(queryClient);
        if (message.type === 'navigate') navigate(message.url);
      }),
    [queryClient],
  );
}
