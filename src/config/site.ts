import { DEFAULT_LANGUAGE, HTML_LANG, INTL_LOCALE, LANGUAGES, type Language } from '../lib/i18n/language';
import { ROUTE_SEGMENTS } from './route-segments';

export const SITE_URL = 'https://saudemais.plovatto.dev';

export const SITE_NAME = 'Saúde+';

export const ROBOTS_INDEXABLE = 'index, follow, max-image-preview:large, max-snippet:-1';

export const ROBOTS_BLOCKED = 'noindex, nofollow';

const SEGMENT_ENTRIES = Object.entries(ROUTE_SEGMENTS);

const TO_LANGUAGE: Record<Language, ReadonlyMap<string, string>> = {
  pt: new Map(),
  en: new Map(SEGMENT_ENTRIES),
};

const FROM_LANGUAGE: Record<Language, ReadonlyMap<string, string>> = {
  pt: new Map(),
  en: new Map(SEGMENT_ENTRIES.map(([pt, en]) => [en, pt])),
};

const PHRASE_LENGTH = Math.max(...SEGMENT_ENTRIES.map(([phrase]) => phrase.split('/').length));

function translateSegments(path: string, dictionary: ReadonlyMap<string, string>): string {
  const segments = path.split('/');
  const translated: string[] = [];
  for (let start = 0; start < segments.length;) {
    let end = Math.min(start + PHRASE_LENGTH, segments.length);
    while (end > start + 1 && !dictionary.has(segments.slice(start, end).join('/'))) end -= 1;
    const phrase = segments.slice(start, end).join('/');
    translated.push(dictionary.get(phrase) ?? phrase);
    start = end;
  }
  return translated.join('/');
}

export const translateRoutePath = (path: string, language: Language) =>
  translateSegments(path, TO_LANGUAGE[language]);

const localizedSlugs = (slug: string): Record<Language, string> => ({
  pt: translateRoutePath(slug, 'pt'),
  en: translateRoutePath(slug, 'en'),
});

export type PublicPageKey = 'login' | 'register' | 'terms' | 'privacy';

export interface PublicPage {
  key: PublicPageKey;
  slugs: Record<Language, string>;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  priority: string;
}

export const PUBLIC_PAGE: Record<PublicPageKey, PublicPage> = {
  login: { key: 'login', slugs: localizedSlugs('login'), changefreq: 'weekly', priority: '1.0' },
  register: { key: 'register', slugs: localizedSlugs('cadastro'), changefreq: 'monthly', priority: '0.8' },
  terms: { key: 'terms', slugs: localizedSlugs('termos'), changefreq: 'yearly', priority: '0.3' },
  privacy: { key: 'privacy', slugs: localizedSlugs('privacidade'), changefreq: 'yearly', priority: '0.3' },
};

export const PUBLIC_PAGES: readonly PublicPage[] = Object.values(PUBLIC_PAGE);

export const HOME_PAGE = PUBLIC_PAGE.login;

export const LANGUAGE_PREFIX: Record<Language, string> = { pt: '', en: '/en' };

export const PRIVATE_PATHS: readonly string[] = [
  '/paciente/',
  '/medico/',
  '/admin/',
  '/notificacoes',
  '/perfis',
  '/esqueci-senha',
  '/redefinir-senha',
  '/confirmar-email',
  '/presenca',
];

export const manifestPath = (language: Language) => `${LANGUAGE_PREFIX[language]}/site.webmanifest`;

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

function prefixLanguage(pathname: string): Language | undefined {
  return LANGUAGES.find((language) => {
    const prefix = LANGUAGE_PREFIX[language];
    return prefix !== '' && (pathname === prefix || pathname.startsWith(`${prefix}/`));
  });
}

export function pathLanguage(pathname: string): Language | undefined {
  return prefixLanguage(pathname) ?? publicPageOf(pathname)?.language;
}

export function canonicalPath(pathname: string): string {
  const language = prefixLanguage(pathname);
  if (!language) return pathname;
  return translateSegments(pathname.slice(LANGUAGE_PREFIX[language].length) || '/', FROM_LANGUAGE[language]);
}

function languagePath(pathname: string, language: Language): string {
  const prefix = LANGUAGE_PREFIX[language];
  const translated = translateRoutePath(pathname, language);
  return prefix && translated === '/' ? prefix : `${prefix}${translated}`;
}

export function localizedPath(path: string, language: Language): string {
  if (!path.startsWith('/')) return path;
  const query = path.search(/[?#]/);
  const pathname = query === -1 ? path : path.slice(0, query);
  return `${languagePath(canonicalPath(pathname), language)}${path.slice(pathname.length)}`;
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
