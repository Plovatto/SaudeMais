import { screen, waitFor, within } from '@testing-library/react';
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
    const { user } = renderApp('/login');

    await user.click(await screen.findByRole('button', { name: 'Idioma: Português' }));
    const menu = within(screen.getByRole('menu', { name: 'Escolher idioma' }));
    expect(menu.getByRole('menuitemradio', { name: 'Português' })).toHaveAttribute('aria-checked', 'true');
    await user.click(menu.getByRole('menuitemradio', { name: 'English' }));

    expect(await screen.findByRole('button', { name: 'Language: English' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false);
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
