import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@constants/areas';
import { initI18n, LANGUAGE_CHOICE_KEY } from '@lib/i18n';
import { mockFetch, renderApp, serveApi, testUser, type ApiCall } from '@/test/render-app';

const systemIs = (...languages: string[]) =>
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);

const patches = (calls: ApiCall[]) =>
  calls.filter((call) => call.method === 'PATCH' && call.url.pathname === '/api/me');

const serveAccount = (locale: 'pt' | 'en' | null, roles: Role[] = ['patient']) => {
  const user = { ...testUser(roles), locale, localeChosen: locale !== null };
  return serveApi(
    roles,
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
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('en');
    await waitFor(() => expect(router.state.location.pathname).toBe('/en/login'));
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false);
  });

  it('moves a public page address in another language to the system language without storing it', async () => {
    systemIs('pt-BR');
    mockFetch(() => undefined);
    const { router } = renderApp('/en/terms?x=1');

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Termos de uso' })).toBeVisible(),
    );
    expect(router.state.location.pathname).toBe('/termos');
    expect(router.state.location.search).toBe('?x=1');
    expect(document.documentElement.lang).toBe('pt-BR');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });

  it('keeps a public page address in the system language and switches to its other version', async () => {
    systemIs('en-US');
    await initI18n('en');
    mockFetch(() => undefined);
    const { user, router } = renderApp('/en/terms?x=1');

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible(),
    );
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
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
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('pt');
  });

  it('keeps the account language on a public page address when signed in', async () => {
    serveAccount('en');
    const { router } = renderApp('/paciente');
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));

    await act(() => router.navigate('/termos'));

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible(),
    );
    expect(router.state.location.pathname).toBe('/en/terms');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('en');
  });

  it('opens the English home from the language prefix when the system is in English', async () => {
    systemIs('en-US');
    await initI18n('en');
    mockFetch(() => undefined);
    const { router } = renderApp('/en');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'All your health in one place.' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/');
  });

  it('saves the choice to the account when signed in', async () => {
    const calls = serveAccount('pt');
    const { user, queryClient, router } = renderApp('/paciente/agendamentos?aba=realizados');

    const menu = await openAccountMenu(user);
    expect(menu.getByRole('group', { name: 'Idioma' })).toBeInTheDocument();
    await user.click(menu.getByRole('menuitemradio', { name: 'English' }));

    await waitFor(() => expect(patches(calls)).toHaveLength(1));
    expect(patches(calls)[0]?.body).toEqual({ locale: 'en', localeChosen: true });
    expect(document.documentElement.lang).toBe('en');
    await waitFor(() => expect(queryClient.getQueryData<{ locale: string }>(['session'])?.locale).toBe('en'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/en/patient/bookings'));
    expect(router.state.location.search).toBe('?tab=past');
  });

  it('applies the language saved in the account when the session loads', async () => {
    const calls = serveAccount('en');
    const { router } = renderApp('/paciente');

    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('en');
    expect(patches(calls)).toHaveLength(0);
    await waitFor(() => expect(router.state.location.pathname).toBe('/en/patient'));
  });

  it('opens the English address of a Portuguese area link for an English account, menu included', async () => {
    serveAccount('en');
    const { router } = renderApp('/paciente/agendamentos');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/patient/bookings'));
    const [bookings] = await screen.findAllByRole('link', { name: /My bookings/ });
    expect(bookings).toHaveAttribute('href', '/en/patient/bookings');
    expect(bookings).toHaveAttribute('aria-current', 'page');

    await act(() => router.navigate('/paciente/consultas/nova'));

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/patient/appointments/new'));
  });

  it('links the crumb of an English chart address to the English schedule', async () => {
    serveAccount('en', ['doctor']);
    const { router } = renderApp('/en/doctor/patients/42/exams');

    const [crumbs] = await screen.findAllByRole('navigation', { name: 'You are here' });
    if (!crumbs) throw new Error('Breadcrumb not found');
    expect(within(crumbs).getByRole('link', { name: 'Schedule' })).toHaveAttribute(
      'href',
      '/en/doctor/schedule',
    );
    expect(router.state.location.pathname).toBe('/en/doctor/patients/42/exams');
  });

  it('brings a Portuguese account from an English area address back to the Portuguese one', async () => {
    serveAccount('pt');
    const { router } = renderApp('/en/patient/appointments/new?x=1');

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente/consultas/nova'));
    expect(router.state.location.search).toBe('?x=1');
  });

  it('saves the system language once, as not chosen, when the account has none yet', async () => {
    systemIs('pt-BR');
    const calls = serveAccount(null);
    renderApp('/paciente');

    await waitFor(() => expect(patches(calls)).toHaveLength(1));
    expect(patches(calls)[0]?.body).toEqual({ locale: 'pt', localeChosen: false });
    await accountTriggers();
    expect(patches(calls)).toHaveLength(1);
    expect(document.documentElement.lang).toBe('pt-BR');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });
});
