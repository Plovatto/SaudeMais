import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { mockFetch, renderApp, signIn, TEST_TOKEN } from '@/test/render-app';
import { SESSION_STORAGE_KEY } from '@lib/auth/token-store';
import { LANGUAGE_STORAGE_KEY } from '@lib/i18n';

const TITLE = 'Toda a sua saúde em um só lugar.';

const renderAt = (path: string) => renderApp(path);

const landingHeading = () => screen.findByRole('heading', { level: 1, name: TITLE });

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

function watchForLanding(): () => boolean {
  let appeared = false;
  const observer = new MutationObserver(() => {
    if (document.body.textContent?.includes(TITLE)) appeared = true;
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  onTestFinished(() => observer.disconnect());
  return () => appeared;
}

describe('landing route', () => {
  it('shows the landing to a visitor at the root', async () => {
    const { router } = renderAt('/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    expect(router.state.location.pathname).toBe('/');
  });

  it('shows the English landing at /en/', async () => {
    renderAt('/en/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'All your health in one place.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/en/sign-up');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/login');
  });

  it('sends a signed-in visitor at the root to their area', async () => {
    signIn(['patient']);
    const landingAppeared = watchForLanding();
    const { router } = renderAt('/');

    expect(screen.queryByRole('heading', { level: 1, name: TITLE })).not.toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(landingAppeared()).toBe(false);
  });

  it('honours destino for a signed-in visitor', async () => {
    signIn(['patient']);
    const landingAppeared = watchForLanding();
    const { router } = renderAt('/?destino=/paciente/agendamentos');

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente/agendamentos'));
    expect(landingAppeared()).toBe(false);
  });

  it('falls back to the landing when the stored session expired', async () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, TEST_TOKEN);
    mockFetch(() => ({ status: 401, body: { message: 'Sua sessão expirou.', code: 'UNAUTHENTICATED' } }));
    const { router } = renderAt('/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});

describe('landing language', () => {
  it('redirects the root to /en/ on first load when English is the stored preference', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    window.history.replaceState(null, '', '/');
    const { router } = renderAt('/');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'All your health in one place.' }),
    ).toBeInTheDocument();
  });

  it('keeps the query when redirecting the root to /en/', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    const { router } = renderAt('/?source=pwa');

    await waitFor(() => expect(router.state.location.pathname).toBe('/en/'));
    expect(router.state.location.search).toBe('?source=pwa');
  });

  it('keeps the Portuguese landing when there is no stored preference', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);
    const { router } = renderAt('/');

    expect(await landingHeading()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('does not send the English landing to Portuguese', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'pt');
    const { router } = renderAt('/en/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'All your health in one place.' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/');
  });
});
