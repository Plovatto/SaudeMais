import { DEFAULT_LANGUAGE, HTML_LANG, INTL_LOCALE, LANGUAGES, type Language } from '../lib/i18n/language';
import { QUERY_NAMES, QUERY_VALUES, ROUTE_SEGMENTS } from './route-segments';

export const SITE_URL = 'https://saudemais.plovatto.dev';

export const SITE_NAME = 'Saúde+';

export const ROBOTS_INDEXABLE = 'index, follow, max-image-preview:large, max-snippet:-1';

export const ROBOTS_BLOCKED = 'noindex, nofollow';

type Dictionary = Record<Language, ReadonlyMap<string, string>>;

interface Phrases {
  separator: string;
  length: number;
  to: Dictionary;
  from: Dictionary;
}

function phrasesOf(words: Readonly<Record<string, string>>, separator: string): Phrases {
  const entries = Object.entries(words);
  return {
    separator,
    length: Math.max(1, ...entries.map(([phrase]) => phrase.split(separator).length)),
    to: { pt: new Map(), en: new Map(entries) },
    from: { pt: new Map(), en: new Map(entries.map(([pt, en]) => [en, pt])) },
  };
}

function translatePhrases(text: string, phrases: Phrases, dictionary: ReadonlyMap<string, string>): string {
  const { separator } = phrases;
  const words = text.split(separator);
  const translated: string[] = [];
  for (let start = 0; start < words.length;) {
    let end = Math.min(start + phrases.length, words.length);
    while (end > start + 1 && !dictionary.has(words.slice(start, end).join(separator))) end -= 1;
    const phrase = words.slice(start, end).join(separator);
    translated.push(dictionary.get(phrase) ?? phrase);
    start = end;
  }
  return translated.join(separator);
}

const SEGMENTS = phrasesOf(ROUTE_SEGMENTS, '/');

const PARAM_NAMES = phrasesOf(QUERY_NAMES, '-');

const PARAM_VALUES: ReadonlyMap<string, ReadonlyMap<string, Partial<Record<Language, string>>>> = new Map(
  Object.entries(QUERY_VALUES).map(([name, values]) => [name, new Map(Object.entries(values))]),
);

export const translateRoutePath = (path: string, language: Language) =>
  translatePhrases(path, SEGMENTS, SEGMENTS.to[language]);

const canonicalParamName = (name: string) =>
  LANGUAGES.reduce(
    (current, language) => translatePhrases(current, PARAM_NAMES, PARAM_NAMES.from[language]),
    name,
  );

function canonicalParamValue(name: string, value: string): string {
  const values = PARAM_VALUES.get(name);
  if (!values || values.has(value)) return value;
  for (const [canonical, words] of values) if (Object.values(words).includes(value)) return canonical;
  return value;
}

export function canonicalSearchParams(params: URLSearchParams): URLSearchParams {
  const canonical = new URLSearchParams();
  for (const [key, value] of params) {
    const name = canonicalParamName(key);
    canonical.append(name, canonicalParamValue(name, value));
  }
  return canonical;
}

export function localizedSearchParams(params: URLSearchParams, language: Language): URLSearchParams {
  const localized = new URLSearchParams();
  for (const [name, value] of canonicalSearchParams(params)) {
    localized.append(
      translatePhrases(name, PARAM_NAMES, PARAM_NAMES.to[language]),
      PARAM_VALUES.get(name)?.get(value)?.[language] ?? value,
    );
  }
  return localized;
}

function localizedSearch(rest: string, language: Language): string {
  const hashAt = rest.indexOf('#');
  const search = hashAt === -1 ? rest : rest.slice(0, hashAt);
  const hash = hashAt === -1 ? '' : rest.slice(hashAt);
  const params = search ? localizedSearchParams(new URLSearchParams(search), language).toString() : '';
  return `${params ? `?${params}` : ''}${hash}`;
}

const localizedSlugs = (slug: string): Record<Language, string> => ({
  pt: translateRoutePath(slug, 'pt'),
  en: translateRoutePath(slug, 'en'),
});

export type PublicPageKey = 'home' | 'login' | 'register' | 'terms' | 'privacy';

export interface PublicPage {
  key: PublicPageKey;
  slugs: Record<Language, string>;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  priority: string;
}

export const PUBLIC_PAGE: Record<PublicPageKey, PublicPage> = {
  home: { key: 'home', slugs: { pt: '', en: '' }, changefreq: 'weekly', priority: '1.0' },
  login: { key: 'login', slugs: localizedSlugs('login'), changefreq: 'weekly', priority: '0.9' },
  register: { key: 'register', slugs: localizedSlugs('cadastro'), changefreq: 'monthly', priority: '0.8' },
  terms: { key: 'terms', slugs: localizedSlugs('termos'), changefreq: 'yearly', priority: '0.3' },
  privacy: { key: 'privacy', slugs: localizedSlugs('privacidade'), changefreq: 'yearly', priority: '0.3' },
};

export const PUBLIC_PAGES: readonly PublicPage[] = Object.values(PUBLIC_PAGE);

export const HOME_PAGE = PUBLIC_PAGE.home;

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

export const shareImageUrl = (language: Language) =>
  pageUrl(language === DEFAULT_LANGUAGE ? '/og.jpg' : `/og-${language}.jpg`);

export const ogLocale = (language: Language) => INTL_LOCALE[language].replace('-', '_');

export function pageTitle(title: string | undefined): string {
  return title && title !== SITE_NAME ? `${title} · ${SITE_NAME}` : SITE_NAME;
}

export const publicPageTitle = (page: PublicPage, title: string) =>
  page.key === HOME_PAGE.key ? SITE_NAME : pageTitle(title);

export function publicPageOf(pathname: string): { page: PublicPage; language: Language } | undefined {
  for (const language of LANGUAGES) {
    const page = PUBLIC_PAGES.find(
      (candidate) =>
        pathname === localizedPagePath(candidate, language) ||
        (candidate.slugs[language] === '' && pathname === LANGUAGE_PREFIX[language]),
    );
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
  return prefixLanguage(pathname) ?? (pathname === '/' ? undefined : publicPageOf(pathname)?.language);
}

const REPEATED_SLASHES = /[/\\]{2,}/g;

export const collapseSlashes = (pathname: string): string => pathname.replace(REPEATED_SLASHES, '/');

export function canonicalPath(rawPathname: string): string {
  const pathname = collapseSlashes(rawPathname);
  const language = prefixLanguage(pathname);
  if (!language) return pathname;
  return translatePhrases(
    pathname.slice(LANGUAGE_PREFIX[language].length) || '/',
    SEGMENTS,
    SEGMENTS.from[language],
  );
}

export const addressLanguage = (pathname: string): Language => prefixLanguage(pathname) ?? DEFAULT_LANGUAGE;

function languagePath(pathname: string, language: Language): string {
  const prefix = LANGUAGE_PREFIX[language];
  const translated = translateRoutePath(pathname, language);
  return `${prefix}${translated}`;
}

export function localizedPath(path: string, language: Language): string {
  if (!path.startsWith('/')) return path;
  const query = path.search(/[?#]/);
  const pathname = query === -1 ? path : path.slice(0, query);
  return `${languagePath(canonicalPath(pathname), language)}${localizedSearch(path.slice(pathname.length), language)}`;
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
