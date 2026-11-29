import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseOption } from '@/test/dropdown';
import { renderApp, serveApi, testUser, type ApiRoute } from '@/test/render-app';

const incomplete = {
  ...testUser(),
  cpf: null,
  sex: null,
  birthDate: null,
  identityComplete: false,
  passwordChangedAt: null,
};

const emptyPage: ApiRoute = () => ({ status: 200, body: { items: [], page: 1, pageSize: 10, total: 0 } });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('identity gate before booking', () => {
  it.each([
    ['/paciente/consultas/nova', 'Agendar consulta'],
    ['/paciente/exames/novo', 'Agendar exame'],
  ])('asks a patient without CPF, sex or birth date to complete the profile at %s', async (path) => {
    serveApi(['patient'], { '/api/me/sessions': emptyPage }, incomplete);
    renderApp(path);

    const gate = within(await screen.findByRole('region', { name: 'Complete seu cadastro para agendar' }));
    expect(gate.getByText('CPF')).toBeInTheDocument();
    expect(gate.getByText('Sexo')).toBeInTheDocument();
    expect(gate.getByText('Data de nascimento')).toBeInTheDocument();
    expect(gate.getByRole('link', { name: 'Completar perfil' })).toHaveAttribute('href', '/paciente/perfil');
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('lists only what is missing', async () => {
    serveApi(['patient'], {}, { ...incomplete, sex: 'male', birthDate: '1990-01-01' });
    renderApp('/paciente/consultas/nova');

    const gate = within(await screen.findByRole('region', { name: 'Complete seu cadastro para agendar' }));
    expect(gate.getByText('CPF')).toBeInTheDocument();
    expect(gate.queryByText('Sexo')).not.toBeInTheDocument();
    expect(gate.queryByText('Data de nascimento')).not.toBeInTheDocument();
  });

  it('opens the profile editor, saves the identity and goes back to the booking', async () => {
    let saved: unknown;
    serveApi(
      ['patient'],
      {
        '/api/me': (method, body) => {
          if (method !== 'PATCH') return undefined;
          saved = body;
          return {
            status: 200,
            body: {
              ...incomplete,
              cpf: '52998224725',
              sex: 'female',
              birthDate: '1990-02-03',
              identityComplete: true,
            },
          };
        },
      },
      incomplete,
    );
    const { user } = renderApp('/paciente/consultas/nova');

    await user.click(await screen.findByRole('link', { name: 'Completar perfil' }));
    const drawer = within(await screen.findByRole('dialog'));
    await user.type(drawer.getByLabelText('CPF'), '52998224725');
    expect(drawer.getByLabelText('CPF')).toHaveValue('529.982.247-25');
    await chooseOption(user, drawer.getByRole('button', { name: /^Sexo/ }), /^Feminino/);
    await user.type(drawer.getByLabelText('Data de nascimento'), '1990-02-03');
    await user.click(drawer.getByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByText('Cadastro completo. Agora é só agendar.')).toBeInTheDocument();
    expect(saved).toEqual({
      fullName: 'Ana Maria Silva',
      phone: null,
      cpf: '529.982.247-25',
      sex: 'female',
      birthDate: '1990-02-03',
    });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Agendar consulta' })).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole('region', { name: 'Complete seu cadastro para agendar' }),
    ).not.toBeInTheDocument();
  });

  it('refuses an invalid CPF before calling the API', async () => {
    const patch = vi.fn<ApiRoute>(() => undefined);
    serveApi(['patient'], { '/api/me': patch }, incomplete);
    const { user } = renderApp('/paciente/consultas/nova');

    await user.click(await screen.findByRole('link', { name: 'Completar perfil' }));
    const drawer = within(await screen.findByRole('dialog'));
    await user.type(drawer.getByLabelText('CPF'), '52998224724');
    await user.click(drawer.getByRole('button', { name: 'Salvar alterações' }));

    expect(await drawer.findByText('Confira o CPF: os dígitos não batem.')).toBeInTheDocument();
    expect(drawer.getByText('Escolha o sexo.')).toBeInTheDocument();
    expect(drawer.getByText('Informe a data de nascimento.')).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalledWith('PATCH', expect.anything(), expect.anything());
  });
});
