import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_STORAGE_KEY } from '@lib/auth/token-store';
import { readSignUpKey, saveSignUpKey, SIGN_UP_KEY_TTL_MS } from './sign-up-key-store';
import {
  apiError,
  mockFetch,
  renderApp,
  requestBody,
  TEST_TOKEN,
  testUser,
  type MockResponse,
} from '@/test/render-app';

const VERIFICATION_TOKEN = 'c'.repeat(43);
const VERIFY_PATH = '/api/users/verify-email';
const INVALID_MESSAGE = /Este link de confirmação é inválido ou já venceu\./;

const session = {
  token: TEST_TOKEN,
  expiresAt: '2026-11-20T12:00:00.000Z',
  user: testUser(['patient']),
};

function serve(routes: Record<string, MockResponse[]>) {
  const paths: string[] = [];
  const fetchMock = mockFetch((path) => {
    paths.push(path);
    return routes[path]?.shift();
  });
  const callsTo = (path: string) => paths.flatMap((called, call) => (called === path ? [call] : []));
  return { fetchMock, callsTo };
}

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

describe('confirm e-mail', () => {
  it('confirms once, signs the person in and opens their area', async () => {
    const { fetchMock, callsTo } = serve({ [VERIFY_PATH]: [{ status: 200, body: session }] });
    const { router } = renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(callsTo(VERIFY_PATH)).toHaveLength(1);
    expect(requestBody(fetchMock, callsTo(VERIFY_PATH)[0])).toEqual({ token: VERIFICATION_TOKEN });
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe(TEST_TOKEN);
    expect(await screen.findByText('E-mail confirmado. Boas-vindas!')).toBeInTheDocument();
  });

  it('sends the request key kept on this device and forgets it after confirming', async () => {
    const requestKey = 'k'.repeat(43);
    saveSignUpKey(requestKey);
    const { fetchMock, callsTo } = serve({ [VERIFY_PATH]: [{ status: 200, body: session }] });
    const { router } = renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(requestBody(fetchMock, callsTo(VERIFY_PATH)[0])).toEqual({
      token: VERIFICATION_TOKEN,
      requestKey,
    });
    expect(readSignUpKey()).toBeNull();
  });

  it('keeps the request key when the confirmation fails so the person can try again', async () => {
    const requestKey = 'k'.repeat(43);
    saveSignUpKey(requestKey);
    const { fetchMock, callsTo } = serve({
      [VERIFY_PATH]: [apiError(429, 'TOO_MANY_REQUESTS'), { status: 200, body: session }],
    });
    const { router, user } = renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(requestBody(fetchMock, callsTo(VERIFY_PATH)[1])).toEqual({
      token: VERIFICATION_TOKEN,
      requestKey,
    });
  });

  it('ignores a request key older than the confirmation window', async () => {
    saveSignUpKey('k'.repeat(43));
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + SIGN_UP_KEY_TTL_MS + 1000 });
    const { fetchMock, callsTo } = serve({ [VERIFY_PATH]: [{ status: 200, body: session }] });
    const { router } = renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(requestBody(fetchMock, callsTo(VERIFY_PATH)[0])).toEqual({ token: VERIFICATION_TOKEN });
  });

  it('does not replace a signed-in session until the person agrees', async () => {
    const previousToken = 'p'.repeat(43);
    sessionStorage.setItem(SESSION_STORAGE_KEY, previousToken);
    const { callsTo } = serve({ [VERIFY_PATH]: [{ status: 200, body: session }] });
    const { router, user } = renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    expect(await screen.findByRole('note')).toHaveTextContent('Você já está conectado a uma conta.');
    expect(callsTo(VERIFY_PATH)).toHaveLength(0);
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe(previousToken);

    await user.click(screen.getByRole('button', { name: 'Confirmar e trocar de conta' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(callsTo(VERIFY_PATH)).toHaveLength(1);
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe(TEST_TOKEN);
  });

  it('removes the token from the address as soon as it is read', async () => {
    serve({});
    const { router } = renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    await waitFor(() => expect(router.state.location.hash).toBe(''));
    expect(router.state.location.pathname).toBe('/confirmar-email');
  });

  it('explains an invalid link and points to a new sign-up or the login', async () => {
    serve({ [VERIFY_PATH]: [apiError(400, 'INVALID_VERIFICATION_TOKEN')] });
    renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    const heading = await screen.findByRole('heading', { level: 1, name: 'Confirmar e-mail' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByText(INVALID_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta de novo' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    expect(screen.queryByLabelText('E-mail')).not.toBeInTheDocument();
  });

  it.each([
    ['without a token', '/confirmar-email'],
    ['with a malformed token', '/confirmar-email#token=curto'],
  ])('points to a new sign-up when opened %s, without calling the API', async (_case, path) => {
    const { callsTo } = serve({});
    renderApp(path);

    expect(await screen.findByText(INVALID_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta de novo' })).toBeInTheDocument();
    expect(callsTo(VERIFY_PATH)).toHaveLength(0);
  });

  it('lets the person try again after a temporary failure', async () => {
    const { callsTo } = serve({
      [VERIFY_PATH]: [apiError(429, 'TOO_MANY_REQUESTS'), { status: 200, body: session }],
    });
    const { router, user } = renderApp(`/confirmar-email#token=${VERIFICATION_TOKEN}`);

    expect(
      await screen.findByText('Muitas tentativas. Aguarde alguns minutos e tente de novo.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(callsTo(VERIFY_PATH)).toHaveLength(2);
  });
});
