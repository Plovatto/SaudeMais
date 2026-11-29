import { DEFAULT_LANGUAGE, HTML_LANG, INTL_LOCALE, LANGUAGES, type Language } from '../lib/i18n/language';

export const SITE_URL = 'https://saudemais.plovatto.dev';

export const SITE_NAME = 'Saúde+';

export const ROBOTS_INDEXABLE = 'index, follow, max-image-preview:large, max-snippet:-1';

export const ROBOTS_BLOCKED = 'noindex, nofollow';

export type PublicPageKey = 'login' | 'register' | 'terms' | 'privacy';

export interface PublicPage {
  key: PublicPageKey;
  slugs: Record<Language, string>;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  priority: string;
}

export const PUBLIC_PAGE: Record<PublicPageKey, PublicPage> = {
  login: { key: 'login', slugs: { pt: 'login', en: 'login' }, changefreq: 'weekly', priority: '1.0' },
  register: {
    key: 'register',
    slugs: { pt: 'cadastro', en: 'sign-up' },
    changefreq: 'monthly',
    priority: '0.8',
  },
  terms: { key: 'terms', slugs: { pt: 'termos', en: 'terms' }, changefreq: 'yearly', priority: '0.3' },
  privacy: {
    key: 'privacy',
    slugs: { pt: 'privacidade', en: 'privacy' },
    changefreq: 'yearly',
    priority: '0.3',
  },
};

export const PUBLIC_PAGES: readonly PublicPage[] = Object.values(PUBLIC_PAGE);

export const HOME_PAGE = PUBLIC_PAGE.login;

export const LANGUAGE_PREFIX: Record<Language, string> = { pt: '', en: '/en' };

export const localizedPagePath = (page: PublicPage, language: Language) =>
  `${LANGUAGE_PREFIX[language]}/${page.slugs[language]}`;

export const pageUrl = (path: string) => `${SITE_URL}${path}`;

export const ogLocale = (language: Language) => INTL_LOCALE[language].replace('-', '_');

export function pageTitle(title: string | undefined): string {
  return title && title !== SITE_NAME ? `${title} · ${SITE_NAME}` : SITE_NAME;
}

export const publicPageTitle = (page: PublicPage, title: string) =>
  page.key === HOME_PAGE.key ? SITE_NAME : pageTitle(title);

export function publicPageOf(pathname: string): { page: PublicPage; language: Language } | undefined {
  for (const language of LANGUAGES) {
    const page = PUBLIC_PAGES.find((candidate) => pathname === localizedPagePath(candidate, language));
    if (page) return { page, language };
  }
  return undefined;
}

export function pathLanguage(pathname: string): Language | undefined {
  const prefixed = LANGUAGES.find((language) => {
    const prefix = LANGUAGE_PREFIX[language];
    return prefix !== '' && (pathname === prefix || pathname.startsWith(`${prefix}/`));
  });
  return prefixed ?? publicPageOf(pathname)?.language;
}

export function localizedPath(path: string, language: Language): string {
  const query = path.search(/[?#]/);
  const pathname = query === -1 ? path : path.slice(0, query);
  const found = publicPageOf(pathname);
  return found ? `${localizedPagePath(found.page, language)}${path.slice(pathname.length)}` : path;
}

export function alternateLinks(page: PublicPage): { hreflang: string; href: string }[] {
  return [
    ...LANGUAGES.map((language) => ({
      hreflang: HTML_LANG[language],
      href: pageUrl(localizedPagePath(page, language)),
    })),
    { hreflang: 'x-default', href: pageUrl(localizedPagePath(page, DEFAULT_LANGUAGE)) },
  ];
}
