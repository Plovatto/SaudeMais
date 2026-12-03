import { useNavigate } from 'react-router';
import { localizedPath } from '@config/site';
import { apiFetch } from '@lib/api/api-fetch';
import { currentLanguage } from '@lib/i18n';
import { currentPushSubscription } from '@lib/pwa/push';
import { removePushSubscription } from '@lib/pwa/push-sync';
import { endSession, sessionToken } from './session';

export function useSignOut(): (options?: { notifyServer?: boolean }) => Promise<void> {
  const navigate = useNavigate();
  return async ({ notifyServer = true } = {}) => {
    const token = sessionToken();
    const subscription = token ? await currentPushSubscription().catch(() => null) : null;
    const pushCleanup =
      token && subscription ? removePushSubscription(subscription, token).catch(() => undefined) : undefined;
    endSession('signed-out');
    const leaving = navigate(localizedPath('/login', currentLanguage()), { replace: true });
    await pushCleanup;
    if (token && notifyServer) await apiFetch('post', '/api/users/logout', { token }).catch(() => undefined);
    await leaving;
  };
}
