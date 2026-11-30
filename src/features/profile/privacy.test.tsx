import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_STORAGE_KEY } from '@lib/auth/token-store';
import { todayInSaoPaulo } from '@lib/date';
import { i18n } from '@lib/i18n';
import { queryKeys } from '@lib/query-keys';
import { MOTION_QUERY } from '@lib/motion';
import { GOODBYE_MS } from './AccountGoodbye';
import { stubMatchMedia } from '@/test/match-media';
import { apiError, renderApp, serveApi, testUser, type ApiRoute, type MockResponse } from '@/test/render-app';

const consents = {
  currentVersion: '2026-11-13',
  acceptances: [{ version: '2026-11-13', acceptedAt: '2026-11-14T13:00:00.000Z' }],
};

function serve(
  roles: Parameters<typeof testUser>[0] = ['patient'],
  routes: Record<string, ApiRoute> = {},
  locale = 'pt',
) {
  return serveApi(
    roles,
    { '/api/me/consents': () => ({ status: 200, body: consents }), ...routes },
    { ...testUser(roles), locale },
  );
}

const openPrivacy = (base = '/paciente') => renderApp(`${base}/perfil?aba=privacidade`);

async function openDeletion(user: ReturnType<typeof openPrivacy>['user']) {
  await user.click(await screen.findByRole('button', { name: 'Excluir conta' }));
  return within(await screen.findByRole('dialog', { name: 'Excluir sua conta?' }));
}

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await act(() => i18n.changeLanguage('pt'));
});

describe('privacy and data', () => {
  it('lists the accepted terms with their version, date and links', async () => {
    serve();
    openPrivacy();

    expect(await screen.findAllByText('Versão de 13/11/2026 · aceita em 14/11/2026')).toHaveLength(2);
    expect(await screen.findByRole('link', { name: /Termos de uso/ })).toHaveAttribute('href', '/termos');
    expect(await screen.findByRole('link', { name: /Política de privacidade/ })).toHaveAttribute(
      'href',
      '/privacidade',
    );
  });

  it('says when no acceptance was recorded', async () => {
    serve(['patient'], {
      '/api/me/consents': () => ({ status: 200, body: { ...consents, acceptances: [] } }),
    });
    openPrivacy();

    expect(await screen.findAllByText('Versão de 13/11/2026 em vigor · sem aceite registrado')).toHaveLength(
      2,
    );
  });

  it('downloads the personal data file and announces it', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:dados');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { calls } = serve(['patient'], { '/api/me/data-export': () => ({ status: 200, body: {} }) });
    const { user } = openPrivacy();

    await user.click(await screen.findByRole('button', { name: 'Baixar meus dados' }));

    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe(
      `meus-dados-${todayInSaoPaulo()}.json`,
    );
    expect(await screen.findByText('Seus dados foram baixados.')).toBeInTheDocument();
    expect(calls.filter((call) => call.url.pathname === '/api/me/data-export')).toHaveLength(1);
  });

  it('shows the rate limit message when the export is refused', async () => {
    serve(['patient'], { '/api/me/data-export': () => apiError(429, 'TOO_MANY_REQUESTS') });
    const { user } = openPrivacy();

    await user.click(await screen.findByRole('button', { name: 'Baixar meus dados' }));

    expect(await screen.findByText(/Muitas tentativas/)).toBeInTheDocument();
  });

  it('lets a doctor delete the account and explains what happens to the visits and records', async () => {
    serve(['doctor', 'patient']);
    const { user } = openPrivacy('/medico');

    const dialog = await openDeletion(user);

    expect(
      dialog.getByText('Suas consultas futuras são canceladas e cada paciente é avisado.'),
    ).toBeInTheDocument();
    expect(
      dialog.getByText(
        'Seu nome e registro continuam nos atendimentos e documentos que você assinou, como exige o prontuário.',
      ),
    ).toBeInTheDocument();
    expect(dialog.queryByText(/Seu nome, e-mail/)).not.toBeInTheDocument();
  });

  it('lets an administrator delete the account with only the steps that apply', async () => {
    serve(['admin']);
    const { user } = openPrivacy('/admin');

    const dialog = await openDeletion(user);

    expect(dialog.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Seu nome, e-mail, telefone e data de nascimento são apagados.',
      'Você sai de todos os aparelhos e não consegue mais entrar com este e-mail.',
    ]);
  });

  it('asks for the password and the confirmation word before deleting', async () => {
    serve();
    const { user } = openPrivacy();
    const dialog = await openDeletion(user);
    const submit = dialog.getByRole('button', { name: 'Excluir conta' });

    expect(dialog.getByLabelText('Senha atual')).toHaveFocus();
    expect(dialog.getByText(/ficam guardados sem seus dados de contato/)).toBeInTheDocument();
    expect(submit).toBeDisabled();
    await user.type(dialog.getByLabelText('Senha atual'), 'senha-segura-123');
    await user.type(dialog.getByLabelText('Digite EXCLUIR para confirmar'), 'apagar');
    expect(submit).toBeDisabled();
    await user.clear(dialog.getByLabelText('Digite EXCLUIR para confirmar'));
    await user.type(dialog.getByLabelText('Digite EXCLUIR para confirmar'), 'excluir');
    expect(submit).toBeEnabled();
  });

  it('shows the wrong password under the field', async () => {
    serve(['patient'], {
      '/api/me/deletion': () =>
        apiError(422, 'INVALID_CURRENT_PASSWORD', { currentPassword: 'A senha atual está incorreta.' }),
    });
    const { user } = openPrivacy();
    const dialog = await openDeletion(user);

    await user.type(dialog.getByLabelText('Senha atual'), 'errada-123');
    await user.type(dialog.getByLabelText('Digite EXCLUIR para confirmar'), 'EXCLUIR');
    await user.click(dialog.getByRole('button', { name: 'Excluir conta' }));

    expect(await dialog.findByText('A senha atual está incorreta.')).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
  });

  it('explains in the active language when the account cannot be deleted', async () => {
    serve(['admin'], { '/api/me/deletion': () => apiError(409, 'ACCOUNT_DELETION_NOT_ALLOWED') }, 'en');
    await act(() => i18n.changeLanguage('en'));
    const { user } = openPrivacy('/admin');
    await user.click(await screen.findByRole('button', { name: 'Delete account' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Delete your account?' }));

    await user.type(dialog.getByLabelText('Current password'), 'senha-segura-123');
    await user.type(dialog.getByLabelText('Type DELETE to confirm'), 'delete');
    await user.click(dialog.getByRole('button', { name: 'Delete account' }));

    expect(
      await dialog.findByText(
        'You are the only active administrator. Give the administrator role to someone else before deleting your account.',
      ),
    ).toBeInTheDocument();
  });

  it('ends the session, clears the cache and says goodbye before going to sign in', async () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    let deletion: MockResponse | undefined;
    const { calls } = serve(['patient'], {
      '/api/me/deletion': (method) => (method === 'POST' ? (deletion = { status: 204 }) : undefined),
    });
    const { user, router, queryClient } = openPrivacy();
    const dialog = await openDeletion(user);
    await user.type(dialog.getByLabelText('Senha atual'), 'senha-segura-123');
    await user.type(dialog.getByLabelText('Digite EXCLUIR para confirmar'), 'EXCLUIR');
    vi.useFakeTimers({ toFake: ['setTimeout'], shouldAdvanceTime: true });

    await user.click(dialog.getByRole('button', { name: 'Excluir conta' }));

    expect(await screen.findByRole('heading', { name: 'Sua conta foi excluída' })).toHaveFocus();
    expect(deletion).toBeDefined();
    expect(calls.find((call) => call.url.pathname === '/api/me/deletion')?.body).toEqual({
      currentPassword: 'senha-segura-123',
      confirmation: 'EXCLUIR',
    });
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(queryClient.getQueryData(queryKeys.consents)).toBeUndefined();
    await act(() => vi.advanceTimersByTimeAsync(GOODBYE_MS));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('waits for the person on the goodbye screen when motion is reduced', async () => {
    stubMatchMedia(() => false);
    serve(['patient'], { '/api/me/deletion': () => ({ status: 204 }) });
    const { user, router } = openPrivacy();
    const dialog = await openDeletion(user);
    await user.type(dialog.getByLabelText('Senha atual'), 'senha-segura-123');
    await user.type(dialog.getByLabelText('Digite EXCLUIR para confirmar'), 'EXCLUIR');
    vi.useFakeTimers({ toFake: ['setTimeout'], shouldAdvanceTime: true });

    await user.click(dialog.getByRole('button', { name: 'Excluir conta' }));
    await screen.findByRole('heading', { name: 'Sua conta foi excluída' });
    await act(() => vi.advanceTimersByTimeAsync(GOODBYE_MS * 2));

    expect(router.state.location.pathname).toBe('/paciente/perfil');
    vi.useRealTimers();
    await user.click(screen.getByRole('link', { name: 'Ir para a entrada' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });
});
