import { useMatches } from 'react-router';
import { SITE_NAME } from '@config/site';
import { AREA_PARAM, DEFAULT_ROLE, roleFromSlug, type NavKey, type Role } from '@constants/areas';
import { useQueryParams } from '@hooks/useSearchParam';
import { useCurrentUser } from '@lib/auth/useSession';

export interface RouteSeo {
  index?: boolean;
}

export interface RouteHandle {
  title?: NavKey;
  seo?: RouteSeo;
  crumb?: NavKey;
  role?: Role;
  surface?: 'brand' | 'landing';
}

export const APP_NAME = SITE_NAME;

export { pageTitle } from '@config/site';

export function useRouteHandle(): RouteHandle {
  return useMatches().reduce<RouteHandle>(
    (merged, match) => ({ ...merged, ...(match.handle as RouteHandle | undefined) }),
    {},
  );
}

export function useAreaRole(): Role {
  const { role } = useRouteHandle();
  const [params] = useQueryParams();
  const { roles } = useCurrentUser();
  return role ?? roleFromSlug(params.get(AREA_PARAM)) ?? roles[0] ?? DEFAULT_ROLE;
}
