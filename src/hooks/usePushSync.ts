import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { pushConfigQuery } from '@lib/api/push-api';
import { useSession } from '@lib/auth/useSession';
import { pushSupported } from '@lib/pwa/push';
import { pushOptedIn } from '@lib/pwa/push-optin';
import { syncPushSubscription } from '@lib/pwa/push-sync';
import { onServiceWorkerMessage } from '@lib/pwa/messages';

export function usePushSync(): void {
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  const { data: publicKey } = useQuery({
    ...pushConfigQuery,
    enabled: userId !== null && pushSupported(),
  });

  useEffect(() => {
    if (userId === null || !publicKey || !pushOptedIn(userId)) return;
    const sync = () => void syncPushSubscription(publicKey).catch(() => undefined);
    sync();
    return onServiceWorkerMessage((message) => {
      if (message.type === 'push-subscription-changed') sync();
    });
  }, [userId, publicKey]);
}
