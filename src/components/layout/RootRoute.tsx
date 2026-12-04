import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { canonicalPath, localizedPath, pathLanguage, publicPageOf, publicPageTitle } from '@config/site';
import { useSessionToken } from '@lib/auth/useSession';
import { useThemeColorSync } from '@hooks/useThemeColorSync';
import { changeLanguage, currentLanguage, onLanguageChange, type Language } from '@lib/i18n';
import { createScrollKey, pageLoadId, pageWasReloaded } from '@lib/scroll-key';
import { applyPageSeo } from '@lib/seo';
import { ConsentBanner } from './ConsentBanner';
import { PAGE_TITLE_ID } from './PageTitle';
import { pageTitle, useRouteHandle } from './route-handle';
import { LogoBadge, SplashScreen } from './SplashScreen';
import { authBackdrop } from './auth-backdrop';

const scrollKey = createScrollKey(pageWasReloaded(), pageLoadId());

function usePageLanguage(): void {
  const { pathname } = useLocation();
  const language = pathLanguage(pathname);
  const anonymous = useSessionToken() === null;

  useEffect(() => {
    if (language && anonymous) void changeLanguage(language);
  }, [language, anonymous]);
}

function useLanguageAddress(): void {
  const location = useLocation();
  const navigate = useNavigate();
  const follow = useEffectEvent((language: Language) => {
    const { pathname, search, hash } = location;
    const state: unknown = location.state;
    const address = `${pathname}${search}${hash}`;
    const target = localizedPath(address, language);
    if (target !== address) void navigate(target, { replace: true, state, preventScrollReset: true });
  });

  useEffect(() => onLanguageChange((language) => follow(language)), []);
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
  const imageAlt = t('seo:shareImageAlt');
  const language = currentLanguage();

  useEffect(() => {
    applyPageSeo({ title: documentTitle, description, imageAlt, path: pathname, index: indexable, language });
  }, [documentTitle, description, imageAlt, indexable, pathname, language]);

  useLayoutEffect(() => {
    const previous = previousPathname.current;
    if (previous === pathname) return;
    previousPathname.current = pathname;
    const heading = document.getElementById(PAGE_TITLE_ID);
    if (canonicalPath(previous) === canonicalPath(pathname)) heading?.focus({ preventScroll: true });
    else heading?.focus();
  }, [pathname]);
}

export function RootRoute() {
  const { surface } = useRouteHandle();
  usePageLanguage();
  useThemeColorSync(surface === 'brand' || surface === 'landing');
  useLanguageAddress();
  useRouteAnnouncement();
  return (
    <>
      <ScrollRestoration getKey={scrollKey} />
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
    <div
      role="status"
      aria-label={t('status.loading')}
      className={`${authBackdrop} grid min-h-dvh place-items-center bg-fixed`}
    >
      <span className="grid size-32 place-items-center">
        <LogoBadge />
      </span>
    </div>
  );
}
