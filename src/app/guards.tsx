import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { RootFallback } from '@components/layout/RootRoute';
import { StandaloneScreen } from '@components/layout/StandaloneScreen';
import { useAreaRole, useRouteHandle } from '@components/layout/route-handle';
import { Swap } from '@components/ui';
import { AREA_PARAM, areaSlug } from '@constants/areas';
import { ConnectionErrorPage, ForbiddenPage } from '@features/errors';
import { AccountGoodbye } from '@features/profile/AccountGoodbye';
import { useSyncLanguagePreference } from '@features/profile/useLanguagePreference';
import { addressLanguage, localizedSearchParams } from '@config/site';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { useQueryParams } from '@hooks/useSearchParam';
import { homeFor, RETURN_TO_PARAM } from '@lib/auth/return-to';
import { useCurrentUser, useSession } from '@lib/auth/useSession';

function SessionGate() {
  const session = useSession();
  const { pathname, search } = useLocation();
  const localize = useLocalizedPath();
  const login = localize('/login');
  if (session.status === 'loading') return <RootFallback />;
  if (session.status === 'unreachable') {
    return (
      <StandaloneScreen>
        <ConnectionErrorPage onRetry={session.retry} />
      </StandaloneScreen>
    );
  }
  if (session.status === 'anonymous') {
    if (session.ended === 'signed-out') return <Navigate to={login} replace />;
    if (session.ended === 'deleted') {
      return (
        <StandaloneScreen>
          <AccountGoodbye />
        </StandaloneScreen>
      );
    }
    const returnTo = new URLSearchParams({ [RETURN_TO_PARAM]: `${pathname}${search}` });
    return (
      <Navigate
        to={localize(`/login?${returnTo}`)}
        replace
        state={{ expired: session.ended === 'expired' }}
      />
    );
  }
  return <Outlet />;
}

export function RequireSession() {
  const session = useSession();
  useSyncLanguagePreference(session.status === 'authenticated' ? session.user : undefined);
  return (
    <Swap state={session.status} flat>
      <SessionGate />
    </Swap>
  );
}

export function RequireRole() {
  const { roles } = useCurrentUser();
  const role = useAreaRole();
  const { role: routeRole } = useRouteHandle();
  const [params] = useQueryParams();
  const { pathname } = useLocation();
  if (!roles.includes(role)) {
    return (
      <StandaloneScreen>
        <ForbiddenPage />
      </StandaloneScreen>
    );
  }
  if (!routeRole && params.get(AREA_PARAM) !== areaSlug(role)) {
    const normalized = new URLSearchParams(params);
    normalized.set(AREA_PARAM, areaSlug(role));
    return (
      <Navigate to={{ search: `?${localizedSearchParams(normalized, addressLanguage(pathname))}` }} replace />
    );
  }
  return <Outlet />;
}

function PublicGate() {
  const session = useSession();
  const [params] = useQueryParams();
  const [shown, setShown] = useState(false);
  if (session.status === 'anonymous' && !shown) setShown(true);
  if (session.status === 'loading') return <RootFallback />;
  if (session.status === 'authenticated') {
    return (
      <>
        <Navigate to={homeFor(session.user.roles, params.get(RETURN_TO_PARAM))} replace />
        {shown && <Outlet />}
      </>
    );
  }
  return <Outlet />;
}

export function PublicOnly() {
  return (
    <Swap state={useSession().status} flat>
      <PublicGate />
    </Swap>
  );
}
