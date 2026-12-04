import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@lib/i18n';
import { chooseOption } from '@/test/dropdown';
import { renderApp } from '@/test/render-app';
import { page, serveSettings as serve, untranslated } from '@/test/settings-fixtures';

const PATH = '/admin/configuracoes/comunicados';
const API = '/api/admin/announcements';

const announcement = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  title: `Comunicado ${id}`,
  body: 'O sistema ficará fora do ar no sábado.',
  severity: 'info',
  audienceRoles: ['patient', 'doctor'],
  audienceUnitIds: [],
  audienceSpecialtyIds: [],
  seenCount: 0,
  dismissedCount: 0,
  startsAt: '2026-11-15T12:00:00.000Z',
  endsAt: '2026-11-20T12:00:00.000Z',
  status: 'active',
  createdAt: '2026-11-14T12:00:00.000Z',
  updatedAt: '2026-11-14T12:00:00.000Z',
  ...untranslated,
  ...overrides,
});

const catalog = {
  '/api/units': () => ({
    status: 200,
    body: [
      { id: 'u1', name: 'Unidade Central', isActive: true },
      { id: 'u2', name: 'Unidade Sul', isActive: true },
    ],
  }),
  '/api/specialties': () => ({ status: 200, body: [{ id: 's1', name: 'Cardiologia', isActive: true }] }),
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-15T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('admin announcements', { timeout: 15_000 }, () => {
  it('lists announcements with audience, schedule and status and filters by status', async () => {
    const { calls } = serve({
      [API]: (_method, _body, url) => ({
        status: 200,
        body: page(
          url.searchParams.get('status') === 'scheduled'
            ? [announcement('B', { status: 'scheduled', severity: 'critical' })]
            : [announcement('A'), announcement('B', { status: 'scheduled', severity: 'critical' })],
        ),
      }),
    });
    const { user } = renderApp(PATH);

    const row = (await screen.findByText('Comunicado A')).closest('li') as HTMLElement;
    expect(within(row).getByText('No ar')).toBeInTheDocument();
    expect(within(row).getByText(/Pacientes e médicos/)).toBeInTheDocument();
    expect(within(row).getByText(/até 20\/11\/2026, 09:00/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Comunicados' })).toHaveAttribute('aria-selected', 'true');

    await chooseOption(user, screen.getByRole('button', { name: /^Situação dos comunicados/ }), 'Agendados');

    await waitFor(() => expect(screen.queryByText('Comunicado A')).not.toBeInTheDocument());
    expect(
      calls.some((call) => call.url.pathname === API && call.url.searchParams.get('status') === 'scheduled'),
    ).toBe(true);
  });

  it('creates an announcement for the chosen roles with a schedule', async () => {
    const { calls } = serve({
      [API]: (method, body) =>
        method === 'POST'
          ? { status: 201, body: announcement('N', body as Record<string, unknown>) }
          : { status: 200, body: page([]) },
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Novo comunicado' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo comunicado' }));

    await user.click(panel.getByRole('button', { name: 'Publicar' }));
    expect(await panel.findByText('Informe o título (até 80 caracteres).')).toBeInTheDocument();
    expect(panel.getByText('Escolha ao menos um perfil.')).toBeInTheDocument();

    await user.type(panel.getByLabelText('Título'), 'Manutenção programada');
    await user.type(panel.getByLabelText('Mensagem'), 'Fora do ar no sábado, das 2h às 4h.');
    await user.click(panel.getByRole('radio', { name: 'Atenção' }));
    await user.click(panel.getByRole('checkbox', { name: 'Pacientes' }));
    await user.click(panel.getByRole('checkbox', { name: 'Médicos' }));
    await user.type(panel.getByLabelText('Início'), '2026-11-10T08:00');
    await user.type(panel.getByLabelText(/^Fim/), '2026-11-10T10:00');
    await user.click(panel.getByRole('button', { name: 'Publicar' }));
    expect(await panel.findByText('O fim precisa ser depois de agora.')).toBeInTheDocument();

    await user.clear(panel.getByLabelText('Início'));
    await user.clear(panel.getByLabelText(/^Fim/));
    await user.type(panel.getByLabelText('Início'), '2026-11-28T08:00');
    await user.type(panel.getByLabelText(/^Fim/), '2026-11-28T06:00');
    await user.click(panel.getByRole('button', { name: 'Publicar' }));
    expect(await panel.findByText('O fim precisa ser depois do início.')).toBeInTheDocument();

    await user.clear(panel.getByLabelText(/^Fim/));
    await user.type(panel.getByLabelText(/^Fim/), '2026-11-28T18:00');
    await user.click(panel.getByRole('button', { name: 'Publicar' }));

    expect(await screen.findByText('Comunicado publicado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST' && call.url.pathname === API)?.body).toEqual({
      title: 'Manutenção programada',
      body: 'Fora do ar no sábado, das 2h às 4h.',
      severity: 'warning',
      audienceRoles: ['patient', 'doctor'],
      audienceUnitIds: [],
      audienceSpecialtyIds: [],
      startsAt: '2026-11-28T11:00:00.000Z',
      endsAt: '2026-11-28T21:00:00.000Z',
    });
  });

  it('targets units and specialties with a live reach estimate and a preview in the chosen severity', async () => {
    const { calls } = serve({
      ...catalog,
      [API]: (method, body) =>
        method === 'POST'
          ? { status: 201, body: announcement('N', body as Record<string, unknown>) }
          : { status: 200, body: page([]) },
      [`${API}/reach`]: (_method, body) => ({
        status: 200,
        body: { users: (body as { audienceUnitIds: string[] }).audienceUnitIds.length > 0 ? 12 : 340 },
      }),
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Novo comunicado' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo comunicado' }));

    const reach = () =>
      panel.getAllByRole('status').find((element) => element.textContent?.includes('alcance'));
    expect(reach()).toHaveTextContent('Escolha os perfis para ver o alcance estimado.');
    expect(panel.queryByRole('group', { name: 'Unidades' })).not.toBeInTheDocument();
    await user.type(panel.getByLabelText('Título'), 'Unidade Sul fechada');
    await user.type(panel.getByLabelText('Mensagem'), 'Atendimento só na Central.');
    await user.click(panel.getByRole('radio', { name: 'Crítico' }));
    expect(panel.getByRole('article', { name: 'Prévia do comunicado' })).toHaveTextContent(
      'Unidade Sul fechada',
    );

    await user.click(panel.getByRole('checkbox', { name: 'Pacientes' }));
    expect(await panel.findByText('340')).toBeInTheDocument();
    await user.click(await panel.findByRole('checkbox', { name: 'Unidade Sul' }));
    await user.click(panel.getByRole('checkbox', { name: 'Cardiologia' }));
    expect(await panel.findByText('12')).toBeInTheDocument();
    expect(
      panel.getAllByRole('status').find((element) => element.textContent?.includes('Alcance')),
    ).toHaveTextContent('Alcance estimado agora: 12 pessoas');
    await user.click(panel.getByRole('button', { name: 'Publicar' }));

    expect(await screen.findByText('Comunicado publicado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST' && call.url.pathname === API)?.body).toMatchObject({
      severity: 'critical',
      audienceRoles: ['patient'],
      audienceUnitIds: ['u2'],
      audienceSpecialtyIds: ['s1'],
    });
  });

  it('clears units and specialties when only administrators are left', async () => {
    const { calls } = serve({
      ...catalog,
      [API]: () => ({
        status: 200,
        body: page([
          announcement('A', {
            audienceRoles: ['patient', 'admin'],
            audienceUnitIds: ['u2'],
            audienceSpecialtyIds: ['gone'],
          }),
        ]),
      }),
      [`${API}/A`]: (_method, body) => ({
        status: 200,
        body: announcement('A', body as Record<string, unknown>),
      }),
      [`${API}/reach`]: () => ({ status: 200, body: { users: null } }),
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Editar Comunicado A' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar comunicado' }));

    expect(await panel.findByRole('checkbox', { name: 'Unidade Sul' })).toBeChecked();
    expect(panel.getByRole('checkbox', { name: 'Especialidade inativa' })).toBeChecked();
    expect(
      await panel.findByText(
        (_text, element) =>
          element?.getAttribute('role') === 'status' &&
          element.textContent === 'Alcance estimado agora: menos de 5 pessoas',
      ),
    ).toBeInTheDocument();
    await user.click(panel.getByRole('checkbox', { name: 'Pacientes' }));
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Comunicado atualizado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      audienceRoles: ['admin'],
      audienceUnitIds: [],
      audienceSpecialtyIds: [],
    });
  });

  it('shows the targets and the reach of each announcement in the list', async () => {
    serve({
      ...catalog,
      [API]: () => ({
        status: 200,
        body: page([
          announcement('A', {
            audienceUnitIds: ['u2', 'gone'],
            audienceSpecialtyIds: ['s1'],
            seenCount: 12,
            dismissedCount: null,
          }),
          announcement('B', { status: 'scheduled' }),
        ]),
      }),
    });
    renderApp(PATH);

    const row = (await screen.findByText('Comunicado A')).closest('li') as HTMLElement;
    expect(
      await within(row).findByText(
        /Pacientes e médicos · unidades: Unidade Sul e Unidade inativa · especialidades: Cardiologia/,
      ),
    ).toBeInTheDocument();
    expect(within(row).getByText('visto por 12 pessoas · menos de 5 dispensaram')).toBeInTheDocument();
    const scheduled = screen.getByText('Comunicado B').closest('li') as HTMLElement;
    expect(within(scheduled).queryByText(/visto por/)).not.toBeInTheDocument();
  });

  it('takes the focus to the audience when no role is chosen', async () => {
    serve({ [API]: () => ({ status: 200, body: page([]) }) });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Novo comunicado' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo comunicado' }));
    await user.type(panel.getByLabelText('Título'), 'Manutenção');
    await user.type(panel.getByLabelText('Mensagem'), 'Fora do ar no sábado.');

    await user.click(panel.getByRole('button', { name: 'Publicar' }));

    const patients = panel.getByRole('checkbox', { name: 'Pacientes' });
    await waitFor(() => expect(patients).toHaveFocus());
    expect(patients).toHaveAttribute('aria-invalid', 'true');
    expect(patients).toHaveAccessibleDescription('Escolha ao menos um perfil.');
  });

  it('edits only what changed and can clear the end', async () => {
    const { calls } = serve({
      [API]: () => ({ status: 200, body: page([announcement('A')]) }),
      [`${API}/A`]: (_method, body) => ({
        status: 200,
        body: announcement('A', body as Record<string, unknown>),
      }),
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Editar Comunicado A' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar comunicado' }));

    expect(panel.getByLabelText('Título')).toHaveValue('Comunicado A');
    expect(panel.getByLabelText('Início')).toHaveValue('2026-11-15T09:00');
    await user.click(panel.getByRole('radio', { name: 'Crítico' }));
    await user.clear(panel.getByLabelText(/^Fim/));
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Comunicado atualizado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      severity: 'critical',
      endsAt: null,
    });
  });

  it('edits the title in the interface language and sends only what changed', async () => {
    const { calls } = serve({
      [API]: () => ({
        status: 200,
        body: page([
          announcement('A', {
            translations: { pt: { title: 'Comunicado A', body: 'Texto novo.' } },
            staleTranslations: [{ locale: 'pt', field: 'body' }],
          }),
        ]),
      }),
      [`${API}/A`]: () => ({ status: 200, body: announcement('A') }),
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Editar Comunicado A' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar comunicado' }));

    expect(panel.getByLabelText('Título')).toHaveValue('Comunicado A');
    expect(panel.queryByLabelText(/\(English\)/)).not.toBeInTheDocument();
    expect(panel.getByLabelText('Mensagem')).toHaveAccessibleDescription(
      'O texto original mudou depois desta tradução. Revise e salve de novo.',
    );
    await user.type(panel.getByLabelText('Título'), ' B');
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Comunicado atualizado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ title: 'Comunicado A B' });
  });

  it('keeps an ended announcement editable without moving its end', async () => {
    const ended = {
      status: 'ended',
      startsAt: '2026-11-01T12:00:00.000Z',
      endsAt: '2026-11-02T12:00:00.000Z',
    };
    const { calls } = serve({
      [API]: () => ({ status: 200, body: page([announcement('A', ended)]) }),
      [`${API}/A`]: () => ({ status: 200, body: announcement('A', ended) }),
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Editar Comunicado A' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar comunicado' }));

    await user.type(panel.getByLabelText('Título'), ' B');
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Comunicado atualizado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ title: 'Comunicado A B' });
  });

  it('puts a scheduled announcement on the air when the start is cleared and only saves real changes', async () => {
    const { calls } = serve({
      [API]: () => ({
        status: 200,
        body: page([announcement('A', { status: 'scheduled', startsAt: '2026-11-20T12:00:00.000Z' })]),
      }),
      [`${API}/A`]: (_method, body) => ({
        status: 200,
        body: announcement('A', body as Record<string, unknown>),
      }),
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Editar Comunicado A' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar comunicado' }));

    expect(panel.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    await user.clear(panel.getByLabelText('Início'));
    await user.clear(panel.getByLabelText(/^Fim/));
    await user.type(panel.getByLabelText(/^Fim/), '2026-11-15T10:00');
    await user.click(panel.getByRole('button', { name: 'Salvar' }));
    expect(await panel.findByText('O fim precisa ser depois de agora.')).toBeInTheDocument();

    await user.clear(panel.getByLabelText(/^Fim/));
    await user.type(panel.getByLabelText(/^Fim/), '2026-11-20T09:00');
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Comunicado atualizado.')).toBeInTheDocument();
    expect(calls.filter((call) => call.method === 'PATCH').map((call) => call.body)).toEqual([
      { startsAt: '2026-11-15T15:00:00.000Z' },
    ]);
  });

  it('asks before deleting and removes it', async () => {
    let deleted = false;
    const { calls } = serve({
      [API]: () => ({ status: 200, body: page(deleted ? [] : [announcement('A')]) }),
      [`${API}/A`]: (method) => {
        if (method === 'DELETE') deleted = true;
        return { status: 204 };
      },
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Apagar Comunicado A' }));
    const confirm = within(await screen.findByRole('dialog', { name: 'Apagar “Comunicado A”?' }));
    await user.click(confirm.getByRole('button', { name: 'Apagar comunicado' }));

    expect(await screen.findByText('Comunicado apagado.')).toBeInTheDocument();
    expect(await screen.findByText('Nenhum comunicado por aqui.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE')).toBe(true);
  });
});

describe('admin announcements in English', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('pt'));
  });

  it('lists, validates and confirms deletion in English', async () => {
    serve({
      [API]: () => ({
        status: 200,
        body: page([
          announcement('A'),
          announcement('B', { status: 'scheduled', severity: 'critical', endsAt: null }),
        ]),
      }),
    });
    const { user } = renderApp(PATH);
    await screen.findByText('Comunicado A');
    await act(() => i18n.changeLanguage('en'));

    const row = screen.getByText('Comunicado A').closest('li') as HTMLElement;
    expect(within(row).getByText('Live')).toBeInTheDocument();
    expect(within(row).getByText(/^Informational · Patients and doctors · until /)).toBeInTheDocument();
    const scheduled = screen.getByText('Comunicado B').closest('li') as HTMLElement;
    expect(within(scheduled).getByText('Scheduled')).toBeInTheDocument();
    expect(within(scheduled).getByText(/· starting /)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Announcements' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'New announcement' }));
    const panel = within(await screen.findByRole('dialog', { name: 'New announcement' }));
    await user.click(panel.getByRole('button', { name: 'Publish' }));
    expect(await panel.findByText('Enter the title (up to 80 characters).')).toBeInTheDocument();
    expect(panel.getByText('Choose at least one role.')).toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Cancel' }));

    await user.click(within(row).getByRole('button', { name: 'Delete Comunicado A' }));
    const confirm = within(await screen.findByRole('dialog', { name: 'Delete “Comunicado A”?' }));
    expect(confirm.getByText(/This can't be undone/)).toBeInTheDocument();
    expect(confirm.getByRole('button', { name: 'Delete announcement' })).toBeInTheDocument();
  });
});
