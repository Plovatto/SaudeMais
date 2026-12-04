import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  localizedPagePath,
  localizedPath,
  PRIVATE_PATHS,
  PUBLIC_PAGE,
  PUBLIC_PAGES,
  SITE_URL,
} from '../src/config/site';
import enNav from '../src/locales/en/nav.json';
import enSeo from '../src/locales/en/seo.json';
import ptNav from '../src/locales/pt/nav.json';
import ptSeo from '../src/locales/pt/seo.json';
import {
  buildDate,
  devPage,
  jsonLdScript,
  manifestShortcuts,
  PAGE_SHELL_FILES,
  pageCopy,
  renderHead,
  renderManifest,
  renderNoscript,
  renderPage,
  renderRobots,
  renderSitemap,
  siteFiles,
  structuredData,
} from './pages';

const template =
  '<html lang="pt-BR"><head><!--seo:head--></head><body><!--seo:noscript--><div id="root"></div></body></html>';

const home = PUBLIC_PAGE.home;
const signUp = PUBLIC_PAGE.register;

describe('seo pages', () => {
  it('fills the head with title, description, canonical, share cards and structured data', () => {
    const head = renderHead(home, 'pt');
    const { title, description } = pageCopy(home, 'pt');

    expect(head).toContain(`<title>${title}</title>`);
    expect(head).toContain(`<meta name="description" content="${description}" />`);
    expect(head).toContain(`<link rel="canonical" href="${SITE_URL}/" />`);
    expect(head).toContain('<meta name="robots" content="index, follow');
    expect(head).toContain('<meta property="og:locale" content="pt_BR" />');
    expect(head).toContain('<meta property="og:locale:alternate" content="en_US" />');
    expect(head).toContain(`<meta property="og:image" content="${SITE_URL}/og.jpg" />`);
    expect(head).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(head).toContain('<script type="application/ld+json">');
  });

  it('shares the preview image of each language', () => {
    const english = renderHead(home, 'en');

    expect(english).toContain(`<meta property="og:image" content="${SITE_URL}/og-en.jpg" />`);
    expect(english).toContain(`<meta name="twitter:image" content="${SITE_URL}/og-en.jpg" />`);
    expect(renderHead(home, 'pt')).toContain(`<meta name="twitter:image" content="${SITE_URL}/og.jpg" />`);
  });

  it('links both languages and points x-default to Portuguese', () => {
    for (const language of ['pt', 'en'] as const) {
      const head = renderHead(signUp, language);

      expect(head).toContain(`<link rel="alternate" hreflang="pt-BR" href="${SITE_URL}/cadastro" />`);
      expect(head).toContain(`<link rel="alternate" hreflang="en" href="${SITE_URL}/en/sign-up" />`);
      expect(head).toContain(`<link rel="alternate" hreflang="x-default" href="${SITE_URL}/cadastro" />`);
    }
  });

  it('gives the home the root canonical in Portuguese and the slash-terminated one in English', () => {
    expect(renderHead(home, 'pt')).toContain(`<link rel="canonical" href="${SITE_URL}/" />`);
    expect(renderHead(home, 'en')).toContain(`<link rel="canonical" href="${SITE_URL}/en/" />`);
  });

  it('links the home alternates to the root of each language', () => {
    const head = renderHead(home, 'en');

    expect(head).toContain(`<link rel="alternate" hreflang="pt-BR" href="${SITE_URL}/" />`);
    expect(head).toContain(`<link rel="alternate" hreflang="en" href="${SITE_URL}/en/" />`);
    expect(head).toContain(`<link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />`);
  });

  it('renders the English page with its own canonical, locale and copy', () => {
    const head = renderHead(signUp, 'en');

    expect(head).toContain('<title>Create account · Saúde+</title>');
    expect(head).toContain(`<link rel="canonical" href="${SITE_URL}/en/sign-up" />`);
    expect(head).toContain('<meta property="og:locale" content="en_US" />');
    expect(head).toContain(`<meta property="og:url" content="${SITE_URL}/en/sign-up" />`);
    expect(structuredData(signUp, 'en')['@graph'].every((node) => node.inLanguage === 'en')).toBe(true);
  });

  it('blocks indexing and drops the canonical and alternates when the page must not be indexed', () => {
    const head = renderHead(home, 'pt', { index: false });

    expect(head).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(head).not.toContain('rel="canonical"');
    expect(head).not.toContain('hreflang');
  });

  it('describes the home as a web application and the other pages as pages of the site', () => {
    const graph = (page: typeof home) => structuredData(page, 'pt')['@graph'].map((node) => node['@type']);

    expect(graph(home)).toEqual(['WebSite', 'WebApplication']);
    expect(graph(signUp)).toEqual(['WebSite', 'WebPage']);
  });

  it('lists the product features of the home in each language', () => {
    for (const [language, seo] of [
      ['pt', ptSeo],
      ['en', enSeo],
    ] as const) {
      const application = structuredData(home, language)['@graph'].find(
        (node) => node['@type'] === 'WebApplication',
      );

      expect(application).toMatchObject({ featureList: seo.featureList });
      expect(seo.featureList).toHaveLength(5);
    }
  });

  it('writes no shell file for the home, which is emitted as the index of each language', () => {
    expect(PAGE_SHELL_FILES).toContain('login.html');
    expect(PAGE_SHELL_FILES).toContain('en/login.html');
    expect(PAGE_SHELL_FILES.filter((name) => name === '.html' || name.endsWith('/.html'))).toEqual([]);
    expect(PAGE_SHELL_FILES).toHaveLength((PUBLIC_PAGES.length - 1) * 2);
  });

  it('keeps the json from closing the script tag early', () => {
    const script = jsonLdScript({ description: 'texto </script><b>' });

    expect(script.match(/<\/script>/g)).toHaveLength(1);
    expect(script).not.toContain('<b>');
  });

  it('replaces both markers and the document language, and refuses a template without them', () => {
    const page = renderPage(template, signUp, 'en');

    expect(page).toContain('<html lang="en">');
    expect(page).toContain('<title>Create account · Saúde+</title>');
    expect(page).toContain('<noscript>');
    expect(page).not.toContain('<!--seo:');
    expect(() => renderPage('<html><head></head></html>', signUp, 'pt')).toThrow(/seo:head/);
  });

  it('links the other public pages of the same language inside the noscript block', () => {
    expect(renderNoscript('pt')).toContain('href="/cadastro"');
    expect(renderNoscript('pt')).toContain('href="/login"');
    expect(renderNoscript('pt')).not.toContain('href="/"');
    expect(renderNoscript('en')).toContain('href="/en/sign-up"');
    expect(renderNoscript('en')).not.toContain('href="/en/"');
    expect(renderNoscript('en')).toContain('Turn on JavaScript');
  });

  it('writes the noscript fallback in every language when the address language is unknown', () => {
    const page = renderPage(template, signUp, 'pt', { index: false, noscript: ['pt', 'en'] });

    expect(page.match(/<noscript>/g)).toHaveLength(2);
    expect(page).toContain('<main lang="pt-BR"');
    expect(page).toContain('<main lang="en"');
    expect(page).toContain('href="/cadastro"');
    expect(page).toContain('href="/en/sign-up"');
  });

  it('lists every public page in both languages with alternates in the sitemap', () => {
    const sitemap = renderSitemap();

    expect(sitemap).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    for (const page of PUBLIC_PAGES) {
      expect(sitemap).toContain(`<loc>${SITE_URL}${localizedPagePath(page, 'pt')}</loc>`);
      expect(sitemap).toContain(`<loc>${SITE_URL}${localizedPagePath(page, 'en')}</loc>`);
      expect(sitemap).toContain(`hreflang="en" href="${SITE_URL}${localizedPagePath(page, 'en')}"`);
    }
    expect(sitemap.match(/<url>/g)).toHaveLength(PUBLIC_PAGES.length * 2);
  });

  it('ranks the home above the sign-in page in the sitemap', () => {
    const sitemap = renderSitemap();
    const entry = (page: typeof home) => {
      const loc = `<loc>${SITE_URL}${localizedPagePath(page, 'pt')}</loc>`;
      return sitemap.split('<url>').find((block) => block.includes(loc)) ?? '';
    };

    expect(entry(home)).toContain('<priority>1.0</priority>');
    expect(entry(PUBLIC_PAGE.login)).toContain('<priority>0.9</priority>');
    expect(sitemap).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(sitemap).toContain(`<loc>${SITE_URL}/en/</loc>`);
  });

  it('dates the sitemap with the build, honoring SOURCE_DATE_EPOCH', () => {
    expect(buildDate('1764374400')).toBe('2025-11-29');
    expect(buildDate('')).toBe(new Date().toISOString().slice(0, 10));
    expect(renderSitemap('2025-11-29')).toContain('<lastmod>2025-11-29</lastmod>');
  });

  it('picks the page and language of the dev server request', () => {
    expect(devPage('/en/terms?x=1')).toEqual({ page: PUBLIC_PAGE.terms, language: 'en' });
    expect(devPage('/en')).toEqual({ page: home, language: 'en' });
    expect(devPage('/en/patient/bookings')).toEqual({ page: home, language: 'en' });
    expect(devPage('/paciente')).toEqual({ page: home, language: 'pt' });
  });

  it('points each language to its own manifest', () => {
    expect(renderHead(home, 'pt')).toContain('<link rel="manifest" href="/site.webmanifest" />');
    expect(renderHead(signUp, 'en')).toContain('<link rel="manifest" href="/en/site.webmanifest" />');
    expect(renderHead(home, 'pt', { index: false })).toContain(
      '<link rel="manifest" href="/site.webmanifest" />',
    );
  });

  it('writes a manifest per language from the same copy, with one identity and scope', () => {
    const portuguese = JSON.parse(renderManifest('pt')) as Record<string, unknown>;
    const english = JSON.parse(renderManifest('en')) as Record<string, unknown>;

    expect(portuguese).toMatchObject({
      id: '/',
      name: 'Saúde+',
      short_name: 'Saúde+',
      lang: 'pt-BR',
      dir: 'ltr',
      description: ptSeo.description,
      start_url: '/login?source=pwa',
      scope: '/',
    });
    expect(english).toMatchObject({
      id: '/',
      name: 'Saúde+',
      short_name: 'Saúde+',
      lang: 'en',
      dir: 'ltr',
      description: enSeo.description,
      start_url: '/en/login?source=pwa',
      scope: '/',
    });
    expect(english['icons']).toEqual(portuguese['icons']);
  });

  it('describes the installed app look and launch behavior', () => {
    const manifest = JSON.parse(renderManifest('pt')) as Record<string, unknown>;

    expect(manifest).toMatchObject({
      display: 'standalone',
      display_override: ['standalone'],
      orientation: 'any',
      theme_color: '#0a6668',
      background_color: '#0a6668',
      categories: ['medical', 'health'],
      launch_handler: { client_mode: 'navigate-existing' },
    });
    expect(manifest['icons']).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: '/icon-maskable-512.png', purpose: 'maskable' }),
        expect.objectContaining({ src: '/badge-96.png', purpose: 'monochrome' }),
      ]),
    );
  });

  it('links the shortcuts to the localized patient pages with localized names', () => {
    expect(manifestShortcuts('pt')).toEqual([
      expect.objectContaining({ name: ptNav.pages.bookAppointment, url: '/paciente/consultas/nova' }),
      expect.objectContaining({ name: ptNav.pages.bookings, url: '/paciente/agendamentos' }),
      expect.objectContaining({ name: ptNav.pages.myHealth, url: '/paciente/saude' }),
    ]);
    expect(manifestShortcuts('en')).toEqual([
      expect.objectContaining({ name: enNav.pages.bookAppointment, url: '/en/patient/appointments/new' }),
      expect.objectContaining({ name: enNav.pages.bookings, url: '/en/patient/bookings' }),
      expect.objectContaining({ name: enNav.pages.myHealth, url: '/en/patient/health' }),
    ]);
  });

  it('keeps crawlers out of the signed-in and token pages in both languages', () => {
    const robots = renderRobots();
    const disallowed = robots
      .split('\n')
      .filter((line) => line.startsWith('Disallow: '))
      .map((line) => line.slice('Disallow: '.length));
    for (const path of PRIVATE_PATHS) {
      expect(disallowed).toContain(path);
      expect(disallowed).toContain(localizedPath(path, 'en'));
    }
    expect(disallowed).toContain('/en/patient/');
    expect(disallowed).toContain('/en/forgot-password');
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
    for (const page of PUBLIC_PAGES) {
      expect(disallowed).not.toContain(localizedPagePath(page, 'pt'));
      expect(disallowed).not.toContain(localizedPagePath(page, 'en'));
    }
  });

  it('emits the manifests, robots and sitemap together', () => {
    expect(Object.keys(siteFiles('2025-11-29')).sort()).toEqual([
      'en/site.webmanifest',
      'robots.txt',
      'site.webmanifest',
      'sitemap.xml',
    ]);
  });

  it('links every public page in both languages from llms.txt', () => {
    const llms = readFileSync('public/llms.txt', 'utf8');

    for (const page of PUBLIC_PAGES) {
      expect(llms).toContain(`(${SITE_URL}${localizedPagePath(page, 'pt')})`);
      expect(llms).toContain(`(${SITE_URL}${localizedPagePath(page, 'en')})`);
    }
  });
});
