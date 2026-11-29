import { useNavigate } from 'react-router';
import { localizedPath } from '@config/site';
import { apiFetch } from '@lib/api/api-fetch';
import { currentLanguage } from '@lib/i18n';
import { endSession, sessionToken } from './session';

export function useSignOut(): (options?: { notifyServer?: boolean }) => Promise<void> {
  const navigate = useNavigate();
  return async ({ notifyServer = true } = {}) => {
    const token = sessionToken();
    endSession('signed-out');
    const leaving = navigate(localizedPath('/login', currentLanguage()), { replace: true });
    if (token && notifyServer) await apiFetch('post', '/api/users/logout', { token }).catch(() => undefined);
    await leaving;
  };
}
