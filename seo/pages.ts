import type { Plugin } from 'vite';
import {
  alternateLinks,
  HOME_PAGE,
  LANGUAGE_PREFIX,
  localizedPagePath,
  localizedPath,
  manifestPath,
  ogLocale,
  pageUrl,
  pathLanguage,
  PRIVATE_PATHS,
  PUBLIC_PAGES,
  publicPageOf,
  publicPageTitle,
  ROBOTS_BLOCKED,
  ROBOTS_INDEXABLE,
  shareImageUrl,
  SITE_NAME,
  SITE_URL,
  type PublicPage,
} from '../src/config/site';
import { PWA_BRAND_COLOR } from '../src/config/pwa-brand';
import {
  MANIFEST_ID,
  MANIFEST_SCOPE,
  PWA_ICON,
  PWA_SHORTCUTS,
  START_URL_PATH,
  START_URL_QUERY,
} from '../src/config/pwa';
import { DEFAULT_LANGUAGE, HTML_LANG, LANGUAGES, type Language } from '../src/lib/i18n/language';
import enNav from '../src/locales/en/nav.json';
import enSeo from '../src/locales/en/seo.json';
import ptNav from '../src/locales/pt/nav.json';
import ptSeo from '../src/locales/pt/seo.json';

const COPY: Record<Language, { nav: typeof ptNav; seo: typeof ptSeo }> = {
  pt: { nav: ptNav, seo: ptSeo },
  en: { nav: enNav, seo: enSeo },
};

const SHELL_PAGES = PUBLIC_PAGES.filter(({ key }) => key !== HOME_PAGE.key);

const HEAD_MARKER = '<!--seo:head-->';
const NOSCRIPT_MARKER = '<!--seo:noscript-->';
const HTML_LANG_ATTRIBUTE = /<html lang="[^"]*"/;

const CONTENT_TYPES: Record<string, string> = {
  webmanifest: 'application/manifest+json',
  txt: 'text/plain; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
};

const MANIFEST_LOOK = {
  display: 'standalone',
  display_override: ['standalone'],
  orientation: 'any',
  background_color: PWA_BRAND_COLOR,
  theme_color: PWA_BRAND_COLOR,
  categories: ['medical', 'health'],
  launch_handler: { client_mode: 'navigate-existing' },
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: '/badge-96.png', sizes: '96x96', type: 'image/png', purpose: 'monochrome' },
  ],
};

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function pageCopy(page: PublicPage, language: Language) {
  const { nav, seo } = COPY[language];
  return { title: publicPageTitle(page, nav.pages[page.key]), description: seo.pages[page.key] };
}

export const jsonLdScript = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

export function structuredData(page: PublicPage, language: Language) {
  const { seo } = COPY[language];
  const { title, description } = pageCopy(page, language);
  const prefix = `${SITE_URL}${LANGUAGE_PREFIX[language]}`;
  const url = pageUrl(localizedPagePath(page, language));
  const inLanguage = HTML_LANG[language];
  const website = {
    '@type': 'WebSite',
    '@id': `${prefix}/#website`,
    url: pageUrl(localizedPagePath(HOME_PAGE, language)),
    name: SITE_NAME,
    description: seo.description,
    inLanguage,
  };
  const shared = { url, description, inLanguage, isPartOf: { '@id': website['@id'] } };
  const pageNode =
    page.key === HOME_PAGE.key
      ? {
          '@type': 'WebApplication',
          '@id': `${prefix}/#app`,
          name: SITE_NAME,
          ...shared,
          applicationCategory: 'HealthApplication',
          operatingSystem: 'Web',
          browserRequirements: seo.browserRequirements,
          featureList: seo.featureList,
          image: shareImageUrl(language),
        }
      : { '@type': 'WebPage', '@id': `${url}#page`, name: title, ...shared };
  return { '@context': 'https://schema.org', '@graph': [website, pageNode] };
}

export function renderHead(
  page: PublicPage,
  language: Language,
  { index = true }: { index?: boolean } = {},
): string {
  const { title, description } = pageCopy(page, language);
  const imageAlt = COPY[language].seo.shareImageAlt;
  const url = pageUrl(localizedPagePath(page, language));
  const meta = (attribute: 'name' | 'property', key: string, value: string) =>
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`;
  const links = index
    ? [
        `<link rel="canonical" href="${url}" />`,
        ...alternateLinks(page).map(
          ({ hreflang, href }) => `<link rel="alternate" hreflang="${hreflang}" href="${href}" />`,
        ),
      ]
    : [];
  return [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', index ? ROBOTS_INDEXABLE : ROBOTS_BLOCKED),
    `<link rel="manifest" href="${manifestPath(language)}" />`,
    ...links,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:locale', ogLocale(language)),
    ...LANGUAGES.filter((other) => other !== language).map((other) =>
      meta('property', 'og:locale:alternate', ogLocale(other)),
    ),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', shareImageUrl(language)),
    meta('property', 'og:image:type', 'image/jpeg'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', shareImageUrl(language)),
    meta('name', 'twitter:image:alt', imageAlt),
    jsonLdScript(structuredData(page, language)),
  ].join('\n    ');
}

export function renderNoscript(language: Language): string {
  const { seo } = COPY[language];
  const links = SHELL_PAGES.map((page) => {
    const href = localizedPagePath(page, language);
    return `<li><a href="${href}">${escapeHtml(pageCopy(page, language).title)}</a></li>`;
  }).join('');
  return [
    '<noscript>',
    `<main lang="${HTML_LANG[language]}" style="max-width: 44rem; padding: 2rem; font-family: system-ui, sans-serif">`,
    `<h1>${escapeHtml(SITE_NAME)}</h1>`,
    `<p>${escapeHtml(seo.description)}</p>`,
    `<p>${escapeHtml(seo.noscript)}</p>`,
    `<ul>${links}</ul>`,
    '</main>',
    '</noscript>',
  ].join('\n    ');
}

export function renderPage(
  html: string,
  page: PublicPage,
  language: Language,
  { noscript = [language], ...options }: { index?: boolean; noscript?: readonly Language[] } = {},
): string {
  for (const marker of [HEAD_MARKER, NOSCRIPT_MARKER]) {
    if (!html.includes(marker)) throw new Error(`index.html is missing ${marker}`);
  }
  return html
    .replace(HTML_LANG_ATTRIBUTE, `<html lang="${HTML_LANG[language]}"`)
    .replace(HEAD_MARKER, () => renderHead(page, language, options))
    .replace(NOSCRIPT_MARKER, () => noscript.map((each) => renderNoscript(each)).join('\n    '));
}

export function buildDate(sourceDateEpoch = process.env.SOURCE_DATE_EPOCH): string {
  const date = sourceDateEpoch ? new Date(Number(sourceDateEpoch) * 1000) : new Date();
  return date.toISOString().slice(0, 10);
}

export function renderSitemap(lastmod = buildDate()): string {
  const urls = PUBLIC_PAGES.flatMap((page) =>
    LANGUAGES.map((language) =>
      [
        '  <url>',
        `    <loc>${pageUrl(localizedPagePath(page, language))}</loc>`,
        ...alternateLinks(page).map(
          ({ hreflang, href }) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`,
        ),
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${page.changefreq}</changefreq>`,
        `    <priority>${page.priority}</priority>`,
        '  </url>',
      ].join('\n'),
    ),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

const pageFileName = (page: PublicPage, language: Language) =>
  `${localizedPagePath(page, language).slice(1)}.html`;

export const PAGE_SHELL_FILES = LANGUAGES.flatMap((language) =>
  SHELL_PAGES.map((page) => pageFileName(page, language)),
);

export function manifestShortcuts(language: Language) {
  return PWA_SHORTCUTS.map(({ page, path }) => {
    const name = COPY[language].nav.pages[page];
    return { name, short_name: name, url: localizedPath(path, language), icons: [PWA_ICON] };
  });
}

export function renderManifest(language: Language): string {
  const manifest = {
    id: MANIFEST_ID,
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: COPY[language].seo.description,
    lang: HTML_LANG[language],
    dir: 'ltr',
    start_url: `${localizedPagePath(START_URL_PATH, language)}${START_URL_QUERY}`,
    scope: MANIFEST_SCOPE,
    ...MANIFEST_LOOK,
    shortcuts: manifestShortcuts(language),
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export function renderRobots(): string {
  const blocked = LANGUAGES.flatMap((language) =>
    PRIVATE_PATHS.map((path) => `Disallow: ${localizedPath(path, language)}`),
  );
  return ['User-agent: *', 'Allow: /', ...blocked, '', `Sitemap: ${pageUrl('/sitemap.xml')}`, ''].join('\n');
}

export function siteFiles(lastmod?: string): Record<string, string> {
  return {
    ...Object.fromEntries(
      LANGUAGES.map((language) => [manifestPath(language).slice(1), renderManifest(language)]),
    ),
    'robots.txt': renderRobots(),
    'sitemap.xml': renderSitemap(lastmod),
  };
}

export function devPage(url: string | undefined): { page: PublicPage; language: Language } | undefined {
  const { pathname } = new URL(url ?? '/', SITE_URL);
  return publicPageOf(pathname) ?? { page: HOME_PAGE, language: pathLanguage(pathname) ?? DEFAULT_LANGUAGE };
}

export function seoPages(): Plugin {
  return {
    name: 'seo-pages',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        const found = context.server ? devPage(context.originalUrl) : undefined;
        return found ? renderPage(html, found.page, found.language) : html;
      },
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? '/', SITE_URL).pathname;
        const fileName = pathname.slice(server.config.base.length);
        const source = new Map(Object.entries(siteFiles())).get(fileName);
        if (source === undefined) return next();
        response.setHeader('Content-Type', CONTENT_TYPES[fileName.split('.').pop() ?? ''] ?? 'text/plain');
        response.end(source);
      });
    },
    generateBundle(_, bundle) {
      const entry = bundle['index.html'];
      if (entry?.type !== 'asset') return;
      const template = String(entry.source);
      const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });
      entry.source = renderPage(template, HOME_PAGE, DEFAULT_LANGUAGE);
      emit(
        '404.html',
        renderPage(template, HOME_PAGE, DEFAULT_LANGUAGE, { index: false, noscript: LANGUAGES }),
      );
      for (const language of LANGUAGES) {
        const folder = LANGUAGE_PREFIX[language].slice(1);
        if (folder) emit(`${folder}/index.html`, renderPage(template, HOME_PAGE, language));
        for (const page of SHELL_PAGES) {
          emit(pageFileName(page, language), renderPage(template, page, language));
        }
      }
      for (const [fileName, source] of Object.entries(siteFiles())) emit(fileName, source);
    },
  };
}
