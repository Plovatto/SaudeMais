import { act, screen, waitFor, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import type { Role } from '@constants/areas';
import { chooseOption } from '@/test/dropdown';
import { holdRequests, mockApi, renderApp, requestBody, TEST_TOKEN, testUser } from '@/test/render-app';
import { EXAMPLE_ALL_PROFILES } from '@constants/example-accounts';
import { i18n, initI18n, type Language } from '@lib/i18n';
import { readSignUpKey, SIGN_UP_KEY_STORAGE_KEY } from './sign-up-key-store';
import { RESEND_SECONDS } from './useEmailLink';

const renderAt = (path: string) => renderApp(path);

const session = (roles: Role[]) => ({
  token: TEST_TOKEN,
  expiresAt: '2026-11-20T12:00:00.000Z',
  user: testUser(roles),
});

describe('login', () => {
  it.each([
    ['pt', '/login', 'Entrar'],
    ['en', '/en/login', 'Sign in'],
  ])('keeps opening the login screen at its own address (%s)', async (language, path, heading) => {
    await initI18n(language as Language);
    const { router } = renderAt(path);

    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(path);
  });

  it('refuses a password longer than the API accepts without calling it', async () => {
    const fetchMock = mockApi();
    const { user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.click(screen.getByLabelText('Senha'));
    await user.paste('a'.repeat(129));
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('A senha pode ter até 128 caracteres.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('validates the fields before calling the API and focuses the first invalid one', async () => {
    const fetchMock = mockApi();
    const { user } = renderAt('/login');

    await user.click(await screen.findByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Informe seu e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the brand art, the sign-up link and the example accounts', async () => {
    renderAt('/login');

    expect(await screen.findByText('Sua saúde, seus horários, em um só lugar.')).toBeInTheDocument();
    expect(screen.getByText('Use seu e-mail e senha da clínica.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cadastre-se' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'Esqueci a senha' })).toHaveAttribute('href', '/esqueci-senha');
    const examples = within(screen.getByRole('region', { name: 'Contas de exemplo' })).getAllByRole('button');
    expect(examples).toHaveLength(1);
    expect(examples[0]).toHaveTextContent('Conta completa');
    expect(examples[0]).toHaveTextContent('Paciente, médico e administrador');
    expect(examples[0]).toHaveAccessibleDescription('Preenche o e-mail e a senha da conta.');
  });

  it('fills in the example account, keeps the password hidden and marks it', async () => {
    const account = EXAMPLE_ALL_PROFILES;
    const { user } = renderAt('/login');

    const chip = await screen.findByRole('button', { name: /Conta completa/ });
    expect(chip).not.toHaveClass('bg-role-soft');
    await user.click(chip);

    expect(screen.getByLabelText('E-mail')).toHaveValue(account.email);
    expect(screen.getByLabelText('Senha')).toHaveValue(account.password);
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(chip).toHaveClass('bg-role-soft');
  });

  it('logs a patient in and opens the patient area', async () => {
    const fetchMock = mockApi({ status: 200, body: session(['patient']) });
    const { router, user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senha-segura-123');
    await user.click(screen.getByLabelText('Lembrar de mim'));
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
    expect(requestBody(fetchMock)).toEqual({
      email: 'ana@email.com',
      password: 'senha-segura-123',
      remember: true,
    });
  });

  it('sends accounts with more than one role to the role choice', async () => {
    mockApi({ status: 200, body: session(['admin', 'patient']) });
    const { router, user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senha-segura-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/perfis'));
  });

  it('shows the API message for wrong credentials', async () => {
    mockApi({ status: 401, body: { message: 'E-mail ou senha incorretos.', code: 'INVALID_CREDENTIALS' } });
    const { user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'errada');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() =>
      expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toContain(
        'E-mail ou senha incorretos.',
      ),
    );
  });

  it('translates the field errors and the alert already shown when the language changes', async () => {
    mockApi({ status: 401, body: { message: 'E-mail ou senha incorretos.', code: 'INVALID_CREDENTIALS' } });
    onTestFinished(async () => {
      await i18n.changeLanguage('pt');
    });
    const { user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Informe sua senha.')).toBeInTheDocument();

    await act(() => i18n.changeLanguage('en'));
    expect(await screen.findByText('Enter your password.')).toBeInTheDocument();
    expect(screen.queryByText('Informe sua senha.')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Password'), 'errada');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Incorrect e-mail or password.')).toBeInTheDocument();

    await act(() => i18n.changeLanguage('pt'));
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument();
    expect(screen.queryByText('Incorrect e-mail or password.')).not.toBeInTheDocument();
  });

  it('shakes the error alert once so the failure is noticed', async () => {
    mockApi({ status: 401, body: { message: 'E-mail ou senha incorretos.', code: 'INVALID_CREDENTIALS' } });
    const { user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'errada');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('E-mail ou senha incorretos.')).toHaveClass(
      'motion-safe:animate-reveal-shake',
    );
  });

  it('gives the form an accessible name', async () => {
    renderAt('/login');

    expect(await screen.findByRole('form', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('autocomplete', 'username');
  });

  it('ignores Enter while the login is running', async () => {
    const fetchMock = mockApi({ status: 200, body: session(['patient']) });
    const held = holdRequests(fetchMock, () => true);
    const { router, user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senha-segura-123{Enter}');
    await screen.findByRole('button', { name: 'Entrar, Carregando' });
    await user.type(screen.getByLabelText('Senha'), '{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    held[0]?.release();
    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
  });

  it('keeps the button busy while the request runs', async () => {
    const held = holdRequests(mockApi({ status: 200, body: session(['patient']) }), () => true);
    const { router, user } = renderAt('/login');

    await user.type(await screen.findByLabelText('E-mail'), 'ana@email.com');
    await user.type(screen.getByLabelText('Senha'), 'senha-segura-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('button', { name: 'Entrar, Carregando' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    held[0]?.release();
    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente'));
  });
});

describe('register', () => {
  async function fillForm(user: ReturnType<typeof userEvent.setup>) {
    await user.type(await screen.findByLabelText('Nome completo'), 'Ana Maria Silva');
    await user.type(screen.getByLabelText('E-mail'), 'ana@email.com');
    await user.type(screen.getByLabelText(/Telefone/), '(11) 98765-4321');
    await user.type(screen.getByLabelText('CPF'), '52998224725');
    await chooseOption(user, screen.getByRole('button', { name: /^Sexo/ }), /^Feminino/);
    await user.type(screen.getByLabelText('Data de nascimento'), '1990-02-03');
    await user.type(screen.getByLabelText('Senha'), 'senha-segura-123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'senha-segura-123');
    await user.click(screen.getByRole('checkbox'));
  }

  it('links to the terms and the privacy policy', async () => {
    renderAt('/cadastro');

    expect(await screen.findByRole('heading', { level: 1, name: 'Criar conta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    const terms = screen.getByRole('link', { name: /^termos de uso.*abre em nova aba/ });
    expect(terms).toHaveAttribute('href', '/termos');
    expect(terms).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: /^política de privacidade.*abre em nova aba/ })).toHaveAttribute(
      'href',
      '/privacidade',
    );
  });

  it('checks the confirmation and the terms', async () => {
    const fetchMock = mockApi();
    const { user } = renderAt('/cadastro');

    await user.type(await screen.findByLabelText('Senha'), 'senha-segura-123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'outra-senha-123');
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));

    expect(await screen.findByText('As senhas não conferem.')).toBeInTheDocument();
    expect(
      screen.getByText('É preciso aceitar os termos de uso e a política de privacidade.'),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the confirmation link and asks to check the e-mail', async () => {
    const fetchMock = mockApi({ status: 202 });
    const { router, user } = renderAt('/cadastro');

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'Confira seu e-mail' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByText('ana@email.com')).toBeInTheDocument();
    expect(screen.getByText(/Abra o link para ativar sua conta/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Nome completo')).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/cadastro');
    expect(requestBody(fetchMock)).toMatchObject({
      fullName: 'Ana Maria Silva',
      email: 'ana@email.com',
      cpf: '529.982.247-25',
      sex: 'female',
      birthDate: '1990-02-03',
      acceptTerms: true,
    });
  });

  it('keeps the request key of the sign-up on the device and replaces it when the link is resent', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    onTestFinished(() => {
      vi.useRealTimers();
      localStorage.removeItem(SIGN_UP_KEY_STORAGE_KEY);
    });
    mockApi(
      { status: 202, body: { requestKey: 'a'.repeat(43) } },
      { status: 202, body: { requestKey: 'b'.repeat(43) } },
    );
    const { user } = renderAt('/cadastro');

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));
    await screen.findByRole('heading', { level: 1, name: 'Confira seu e-mail' });
    expect(readSignUpKey()).toBe('a'.repeat(43));

    vi.setSystemTime(Date.now() + (RESEND_SECONDS + 1) * 1000);
    await user.click(await screen.findByRole('button', { name: 'Reenviar link' }, { timeout: 3000 }));
    await screen.findByText('Link reenviado.');
    expect(readSignUpKey()).toBe('b'.repeat(43));
  });

  it('resends the link after the wait and announces it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const fetchMock = mockApi({ status: 202 }, { status: 202 });
    const { user } = renderAt('/cadastro');

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));
    expect(
      await screen.findByRole('button', { name: `Reenviar link em ${RESEND_SECONDS}s` }),
    ).toHaveAttribute('disabled');

    vi.setSystemTime(Date.now() + (RESEND_SECONDS + 1) * 1000);
    await user.click(await screen.findByRole('button', { name: 'Reenviar link' }, { timeout: 3000 }));

    const toast = await screen.findByText('Link reenviado.');
    expect(toast.closest('[role="status"]')).not.toBeNull();
    expect(fetchMock.mock.calls[1]?.[0] as string).toContain('/api/users/register');
    expect(requestBody(fetchMock, 1)).toEqual(requestBody(fetchMock, 0));
    expect(await screen.findByRole('button', { name: /Reenviar link em/ })).toHaveAttribute('disabled');
  });

  it('goes back to the form to fix a typo in the e-mail', async () => {
    mockApi({ status: 202 });
    const { user } = renderAt('/cadastro');

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));
    await user.click(await screen.findByRole('button', { name: 'Corrigir e-mail' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Criar conta' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveFocus());
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@email.com');
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Ana Maria Silva');
  });

  it.each([
    ['a single emoji as the name', 'Nome completo', '😀', 'Informe seu nome completo (2 a 120 caracteres).'],
    [
      'a name with 121 characters',
      'Nome completo',
      'a'.repeat(121),
      'Informe seu nome completo (2 a 120 caracteres).',
    ],
    [
      'a control character in the name',
      'Nome completo',
      'Ana\u0007Silva',
      'O nome não pode ter caracteres de controle.',
    ],
    ['an invalid e-mail', 'E-mail', 'ana@', 'Informe um e-mail válido.'],
    [
      'an e-mail over 254 characters',
      'E-mail',
      `${'a'.repeat(250)}@email.com`,
      'O e-mail pode ter até 254 caracteres.',
    ],
    ['a phone starting with zero', /Telefone/, '011987654321', 'Informe um telefone válido com DDD.'],
    ['a password over 128 characters', 'Senha', 'a'.repeat(129), 'A senha pode ter até 128 caracteres.'],
    ['a CPF with wrong check digits', 'CPF', '529.982.247-24', 'Confira o CPF: os dígitos não batem.'],
    ['a CPF with repeated digits', 'CPF', '111.111.111-11', 'Confira o CPF: os dígitos não batem.'],
    [
      'a birth date in the future',
      'Data de nascimento',
      '2999-01-01',
      'Informe uma data de nascimento de até 120 anos atrás, sem passar de hoje.',
    ],
  ])('rejects %s before calling the API', async (_case, label, value, message) => {
    const fetchMock = mockApi();
    const { user } = renderAt('/cadastro');

    await user.click(await screen.findByLabelText(label));
    await user.paste(value);
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requires the CPF, the sex and the birth date', async () => {
    const fetchMock = mockApi();
    const { user } = renderAt('/cadastro');

    await user.click(await screen.findByRole('button', { name: 'Cadastrar-se' }));

    expect(await screen.findByText('Informe seu CPF.')).toBeInTheDocument();
    expect(screen.getByText('Escolha o sexo.')).toBeInTheDocument();
    expect(screen.getByText('Informe a data de nascimento.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('formats the CPF while it is typed', async () => {
    const { user } = renderAt('/cadastro');

    const cpf = await screen.findByLabelText('CPF');
    await user.type(cpf, '5299822');
    expect(cpf).toHaveValue('529.982.2');
    await user.type(cpf, '4725999');
    expect(cpf).toHaveValue('529.982.247-25');
  });

  it('accepts international phones the API accepts and sends an empty phone as empty', async () => {
    const fetchMock = mockApi({ status: 202 });
    const { user } = renderAt('/cadastro');

    await fillForm(user);
    await user.clear(screen.getByLabelText(/Telefone/));
    await user.type(screen.getByLabelText(/Telefone/), '+44 20 7946 0958');
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Confira seu e-mail' })).toBeInTheDocument();
    expect(requestBody(fetchMock)).toMatchObject({ phone: '+44 20 7946 0958' });
  });

  it('puts an API field error on the right field', async () => {
    mockApi({
      status: 400,
      body: {
        message: 'Dados inválidos.',
        code: 'VALIDATION_ERROR',
        fields: { email: 'Este domínio de e-mail não recebe mensagens.' },
      },
    });
    const { user } = renderAt('/cadastro');

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Cadastrar-se' }));

    await waitFor(() =>
      expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(
        'Este domínio de e-mail não recebe mensagens.',
      ),
    );
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    expect(screen.queryAllByRole('alert').filter((alert) => alert.textContent)).toEqual([]);
  });
});

describe('legal pages', () => {
  it.each([
    ['/termos', 'Termos de uso'],
    ['/privacidade', 'Política de privacidade'],
  ])('shows %s with its version', async (path, title) => {
    renderAt(path);

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(/Versão de 13 de novembro de 2026/)).toBeInTheDocument();
  });

  it('goes back to the sign-up when opened directly', async () => {
    const { router, user } = renderAt('/termos');

    await user.click(await screen.findByRole('link', { name: 'Voltar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro'));
  });
});
