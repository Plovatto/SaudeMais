import { useEffect, useEffectEvent } from 'react';
import { useLocation, useMatches } from 'react-router';
import { trackPageView } from '@lib/analytics';

export function useRouteAnalytics(): void {
  const { pathname, search } = useLocation();
  const params = useMatches().at(-1)?.params;
  const report = useEffectEvent(() => trackPageView(pathname, search, params ?? {}));

  useEffect(() => report(), [pathname, search]);
}
