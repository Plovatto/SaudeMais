import { createMemoryRouter, type RouteObject } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROUTE_SEGMENTS } from '@config/route-segments';
import { canonicalPath, LANGUAGE_PREFIX, localizedPath } from '@config/site';
import { SESSION_STORAGE_KEY } from '@lib/auth/token-store';
import { LANGUAGE_CHOICE_KEY } from '@lib/i18n';
import { routes } from './routes';

function patterns(list: readonly RouteObject[], parent = ''): string[] {
  return list.flatMap((route) => {
    const pattern = route.path === undefined ? parent : `${parent}/${route.path}`;
    return [...(route.path === undefined ? [] : [pattern]), ...patterns(route.children ?? [], pattern)];
  });
}

const words = (phrases: readonly string[]) => new Set(phrases.flatMap((phrase) => phrase.split('/')));

const literals = (path: string) =>
  path.split('/').filter((segment) => segment !== '' && segment !== '*' && !/^(:|\d+$)/.test(segment));

const prefix = LANGUAGE_PREFIX.en;
const all = patterns(routes);
const english = all.filter((pattern) => pattern === prefix || pattern.startsWith(`${prefix}/`));
const portuguese = all.filter((pattern) => !english.includes(pattern));

describe('localized routes', () => {
  it('has an English slug for every segment of every Portuguese route', () => {
    const portugueseWords = words(Object.keys(ROUTE_SEGMENTS));
    const englishWords = words(Object.values(ROUTE_SEGMENTS));

    expect(portuguese.length).toBeGreaterThan(30);
    for (const pattern of portuguese) {
      expect(
        literals(pattern).filter((segment) => !portugueseWords.has(segment)),
        pattern,
      ).toEqual([]);
      const translated = localizedPath(pattern, 'en').slice(prefix.length);
      expect(
        literals(translated).filter((segment) => !englishWords.has(segment)),
        pattern,
      ).toEqual([]);
    }
  });

  it('builds the English tree from the same routes, under the language prefix', () => {
    expect(new Set(english)).toEqual(
      new Set([prefix, ...portuguese.map((pattern) => localizedPath(pattern, 'en'))]),
    );
  });

  it('goes from every Portuguese route to English and back', () => {
    for (const pattern of portuguese) expect(canonicalPath(localizedPath(pattern, 'en'))).toBe(pattern);
  });
});

describe('first load before the translations are ready', () => {
  afterEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.restoreAllMocks();
  });

  async function loadRouter(entries: string[]) {
    const path = entries.at(-1) ?? '/';
    vi.resetModules();
    sessionStorage.setItem(SESSION_STORAGE_KEY, 'A'.repeat(43));
    window.history.replaceState(null, '', path);
    const [{ routes: freshRoutes }, { i18n }] = await Promise.all([import('./routes'), import('@lib/i18n')]);
    expect(i18n.isInitialized).toBeFalsy();
    const router = createMemoryRouter(freshRoutes, { initialEntries: entries });
    await vi.waitFor(() => expect(router.state.initialized).toBe(true), { timeout: 5000 });
    return router;
  }

  async function firstLoad(path: string) {
    return (await loadRouter([path])).state.location.pathname;
  }

  it('replaces the history entry when going back to an address in the other language', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);
    const router = await loadRouter(['/paciente/agendamentos', '/en/patient']);

    await router.navigate(-1);

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/en/patient/bookings'));
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('keeps a signed-in English address in English', async () => {
    expect(await firstLoad('/en/patient')).toBe('/en/patient');
  });

  it('sends a Portuguese address to English when the chosen language is English', async () => {
    localStorage.setItem(LANGUAGE_CHOICE_KEY, 'en');

    expect(await firstLoad('/paciente/agendamentos')).toBe('/en/patient/bookings');
  });

  it('sends a Portuguese address to English when the system language is English', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);

    expect(await firstLoad('/paciente/agendamentos')).toBe('/en/patient/bookings');
  });

  it('sends an English address to Portuguese when the system language is Portuguese', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-BR']);

    expect(await firstLoad('/en/patient/bookings')).toBe('/paciente/agendamentos');
  });

  it.each([
    ['/en//evil.example', '/evil.example'],
    ['/en///evil.example/login', '/evil.example/login'],
    ['/en/%2Fevil.example', '/evil.example'],
    ['/en/%5Cevil.example', '/%5Cevil.example'],
  ])('keeps %s on this site when following the language', async (path, expected) => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-BR']);

    expect(await firstLoad(path)).toBe(expected);
  });

  it('prefers the chosen language over the system language', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-BR']);
    localStorage.setItem(LANGUAGE_CHOICE_KEY, 'en');

    expect(await firstLoad('/paciente/agendamentos')).toBe('/en/patient/bookings');
  });

  it('keeps the address language for crawlers', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-BR']);
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    );

    expect(await firstLoad('/en/patient')).toBe('/en/patient');
  });
});
