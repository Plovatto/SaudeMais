import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { DEFAULT_LANGUAGE } from '@lib/i18n';
import { applyPageSeo } from '@lib/seo';
import { ConsentBanner } from './ConsentBanner';
import { PAGE_TITLE_ID } from './PageTitle';
import { pageTitle, useRouteHandle } from './route-handle';
import { SplashScreen } from './SplashScreen';
import { authBackdrop } from './auth-backdrop';

function useRouteAnnouncement(): void {
  const { title, seo } = useRouteHandle();
  const { t, i18n } = useTranslation('nav');
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const seoTitle = i18n.resolvedLanguage === DEFAULT_LANGUAGE ? seo?.title : undefined;
  const documentTitle = pageTitle(title && t(title));
  const seoDescription = seo?.description;
  const indexable = seo?.index === true;

  useEffect(() => {
    applyPageSeo({
      title: seoTitle ?? documentTitle,
      description: seoDescription,
      path: pathname,
      index: indexable,
    });
  }, [documentTitle, seoTitle, seoDescription, indexable, pathname]);

  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    document.getElementById(PAGE_TITLE_ID)?.focus();
  }, [pathname]);
}

export function RootRoute() {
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
