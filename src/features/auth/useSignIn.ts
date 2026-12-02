import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useQueryParams } from '@hooks/useSearchParam';
import type { ResponseOf } from '@lib/api/api-fetch';
import { homeFor, RETURN_TO_PARAM, ROLE_SELECT_PATH } from '@lib/auth/return-to';
import { startSession } from '@lib/auth/session';
import { sessionQuery } from '@lib/auth/useSession';
import { track } from '@lib/analytics';
import { motionAllowed } from '@lib/motion';
import { endAuthLeave, leaveAuth } from './auth-leave';

export type SignedInSession = ResponseOf<'/api/users/login', 'post'>;

const DONE_MS = 360;

export function useSignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useQueryParams();
  const [done, setDone] = useState(false);

  const signIn = useCallback(
    async (session: SignedInSession, remember: boolean) => {
      try {
        const home = homeFor(session.user.roles, params.get(RETURN_TO_PARAM));
        if (motionAllowed()) {
          setDone(true);
          await new Promise((resolve) => setTimeout(resolve, DONE_MS));
          await leaveAuth(home === ROLE_SELECT_PATH ? 'page' : 'app');
        }
        startSession(session.token, remember);
        track('login');
        queryClient.setQueryData(sessionQuery.queryKey, {
          birthDate: null,
          cpf: null,
          sex: null,
          identityComplete: false,
          passwordChangedAt: null,
          ...session.user,
        });
        void queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey });
        await navigate(home, { replace: true, viewTransition: true });
      } catch (error) {
        setDone(false);
        throw error;
      } finally {
        endAuthLeave();
      }
    },
    [navigate, params, queryClient],
  );

  return { done, signIn };
}
