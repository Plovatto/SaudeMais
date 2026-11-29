import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { publicPageOf, publicPageTitle } from '@config/site';
import { useSessionToken } from '@lib/auth/useSession';
import { changeLanguage, currentLanguage } from '@lib/i18n';
import { applyPageSeo } from '@lib/seo';
import { ConsentBanner } from './ConsentBanner';
import { PAGE_TITLE_ID } from './PageTitle';
import { pageTitle, useRouteHandle } from './route-handle';
import { SplashScreen } from './SplashScreen';
import { authBackdrop } from './auth-backdrop';

function usePageLanguage(): void {
  const { pathname } = useLocation();
  const language = publicPageOf(pathname)?.language;
  const anonymous = useSessionToken() === null;

  useEffect(() => {
    if (language && anonymous) void changeLanguage(language);
  }, [language, anonymous]);
}

function useRouteAnnouncement(): void {
  const { title, seo } = useRouteHandle();
  const { t } = useTranslation(['nav', 'seo']);
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const indexable = seo?.index === true;
  const found = indexable ? publicPageOf(pathname) : undefined;
  const navTitle = title && t(title);
  const documentTitle = found ? publicPageTitle(found.page, navTitle ?? '') : pageTitle(navTitle);
  const description = found ? t(`seo:pages.${found.page.key}`) : t('seo:description');
  const language = currentLanguage();

  useEffect(() => {
    applyPageSeo({ title: documentTitle, description, path: pathname, index: indexable, language });
  }, [documentTitle, description, indexable, pathname, language]);

  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    document.getElementById(PAGE_TITLE_ID)?.focus();
  }, [pathname]);
}

export function RootRoute() {
  usePageLanguage();
  useRouteAnnouncement();
  return (
    <>
      <ScrollRestoration />
      <Outlet />
      <ConsentBanner />
    </>
  );
}

const FALLBACK_DELAY_MS = 800;

export function RootFallback() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), FALLBACK_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (visible) {
    return (
      <div className="motion-safe:animate-fade">
        <SplashScreen />
      </div>
    );
  }
  return (
    <div role="status" aria-label={t('status.loading')} className={`${authBackdrop} min-h-dvh bg-fixed`} />
  );
}
