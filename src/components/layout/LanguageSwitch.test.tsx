import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '@lib/i18n';
import { mockFetch, renderApp, serveApi, testUser, type ApiCall } from '@/test/render-app';

const patches = (calls: ApiCall[]) =>
  calls.filter((call) => call.method === 'PATCH' && call.url.pathname === '/api/me');

const servePatient = (locale: 'pt' | 'en' | null) => {
  const user = { ...testUser(), locale };
  return serveApi(
    ['patient'],
    {
      '/api/me': (method, body) =>
        method === 'PATCH' ? { status: 200, body: { ...user, ...(body as object) } } : undefined,
    },
    user,
  ).calls;
};

const accountTriggers = () =>
  screen.findAllByRole('button', { name: /abrir menu da conta/ }, { timeout: 10_000 });

async function openAccountMenu(user: ReturnType<typeof renderApp>['user']) {
  const [trigger] = await accountTriggers();
  if (!trigger) throw new Error('Account menu not found');
  await user.click(trigger);
  return within(screen.getByRole('menu', { name: 'Menu da conta' }));
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('language switch', { timeout: 20_000 }, () => {
  it('switches the language on the login screen and keeps it only in the browser', async () => {
    const fetchMock = mockFetch(() => undefined);
    const { user, router } = renderApp('/login');

    await user.click(await screen.findByRole('button', { name: 'Idioma: Português' }));
    const menu = within(screen.getByRole('menu', { name: 'Escolher idioma' }));
    expect(menu.getByRole('menuitemradio', { name: 'Português' })).toHaveAttribute('aria-checked', 'true');
    await user.click(menu.getByRole('menuitemradio', { name: 'English' }));

    expect(await screen.findByRole('button', { name: 'Language: English' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    expect(router.state.location.pathname).toBe('/en/login');
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false);
  });

  it('follows the language of a public page address and switches to its other version', async () => {
    mockFetch(() => undefined);
    const { user, router } = renderApp('/en/terms?x=1');

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible(),
    );
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    const alternates = [...document.head.querySelectorAll('link[rel="alternate"]')].map((link) => [
      link.getAttribute('hreflang'),
      link.getAttribute('href'),
    ]);
    expect(alternates).toEqual([
      ['pt-BR', 'https://saudemais.plovatto.dev/termos'],
      ['en', 'https://saudemais.plovatto.dev/en/terms'],
      ['x-default', 'https://saudemais.plovatto.dev/termos'],
    ]);
    const localeAlternates = () =>
      [...document.head.querySelectorAll('meta[property="og:locale:alternate"]')].map((meta) =>
        meta.getAttribute('content'),
      );
    expect(localeAlternates()).toEqual(['pt_BR']);

    await user.click(screen.getByRole('button', { name: 'Language: English' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Português' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Termos de uso' })).toBeVisible(),
    );
    expect(router.state.location.pathname).toBe('/termos');
    expect(router.state.location.search).toBe('?x=1');
    await waitFor(() => expect(localeAlternates()).toEqual(['en_US']));
    expect(document.head.querySelector('meta[property="og:locale"]')).toHaveAttribute('content', 'pt_BR');
  });

  it('keeps the account language on a public page address when signed in', async () => {
    servePatient('en');
    const { router } = renderApp('/paciente');
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));

    await act(() => router.navigate('/termos'));

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible(),
    );
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });

  it('opens the English home from the language prefix', async () => {
    mockFetch(() => undefined);
    const { router } = renderApp('/en');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/login'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
  });

  it('saves the choice to the account when signed in', async () => {
    const calls = servePatient('pt');
    const { user, queryClient } = renderApp('/paciente');

    const menu = await openAccountMenu(user);
    expect(menu.getByRole('group', { name: 'Idioma' })).toBeInTheDocument();
    await user.click(menu.getByRole('menuitemradio', { name: 'English' }));

    await waitFor(() => expect(patches(calls)).toHaveLength(1));
    expect(patches(calls)[0]?.body).toEqual({ locale: 'en' });
    expect(document.documentElement.lang).toBe('en');
    await waitFor(() => expect(queryClient.getQueryData<{ locale: string }>(['session'])?.locale).toBe('en'));
  });

  it('applies the language saved in the account when the session loads', async () => {
    const calls = servePatient('en');
    renderApp('/paciente');

    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    expect(patches(calls)).toHaveLength(0);
  });

  it('saves the current language once when the account has none yet', async () => {
    const calls = servePatient(null);
    renderApp('/paciente');

    await waitFor(() => expect(patches(calls)).toHaveLength(1));
    expect(patches(calls)[0]?.body).toEqual({ locale: 'pt' });
    await accountTriggers();
    expect(patches(calls)).toHaveLength(1);
    expect(document.documentElement.lang).toBe('pt-BR');
  });
});
