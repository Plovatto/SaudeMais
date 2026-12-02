import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  adminInsights,
  adminOperations,
  adminReport as report,
  emptyReport,
  reportCounts as counts,
} from '@/test/admin-report';
import { openTab, renderApp, serveApi, type MockResponse } from '@/test/render-app';

const serve = (
  respond: (url: URL) => MockResponse,
  exportFile?: (url: URL) => MockResponse,
  insights: (url: URL) => MockResponse = () => ({ status: 200, body: adminInsights() }),
) =>
  serveApi(['admin'], {
    '/api/admin/reports': (_method, _body, url) => respond(url),
    '/api/admin/reports/insights': (_method, _body, url) => insights(url),
    '/api/admin/reports/operations': () => ({ status: 200, body: adminOperations() }),
    '/api/admin/reports/export': (_method, _body, url) => exportFile?.(url),
  });

const lastQuery = (calls: ReturnType<typeof serve>['calls']) => {
  const url = calls.filter((call) => call.url.pathname === '/api/admin/reports').at(-1)?.url;
  return { from: url?.searchParams.get('from'), to: url?.searchParams.get('to') };
};

const section = async (name: string) => within(await screen.findByRole('region', { name }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-15T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('admin reports', () => {
  it('opens from the admin navigation and asks for the last 30 days', async () => {
    const { calls } = serve(() => ({ status: 200, body: report() }));
    const { user, router } = renderApp('/admin');
    const nav = await screen.findAllByRole('link', { name: 'Relatórios' });

    await user.click(nav[0]!);

    expect(await screen.findByRole('heading', { level: 1, name: 'Relatórios' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/relatorios');
    expect(await screen.findByText('17/10/2026 a 15/11/2026')).toBeInTheDocument();
    expect(
      calls.some(
        ({ url }) =>
          url.pathname === '/api/admin/reports' &&
          url.searchParams.get('from') === '2026-10-16' &&
          url.searchParams.get('to') === '2026-11-14',
      ),
    ).toBe(true);
    expect(screen.getByRole('radio', { name: '30 dias' })).toBeChecked();
  });

  it('puts a preset in the URL and in the request', async () => {
    const { calls } = serve(() => ({ status: 200, body: report() }));
    const { user, router } = renderApp('/admin/relatorios');
    await section('Agendamentos por dia');

    await user.click(screen.getByRole('radio', { name: '7 dias' }));

    await waitFor(() => expect(router.state.location.search).toBe('?periodo=7'));
    await waitFor(() => expect(lastQuery(calls)).toEqual({ from: '2026-11-08', to: '2026-11-14' }));
    expect(screen.getByRole('radio', { name: '7 dias' })).toBeChecked();
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it.each([
    ['Este mês', '?periodo=mes', { from: '2026-11-01', to: '2026-11-01' }],
    ['Hoje', '?periodo=hoje', { from: '2026-11-01', to: '2026-11-01' }],
  ])('keeps %s chosen on the first day of the month', async (name, search, period) => {
    vi.setSystemTime(new Date('2026-11-01T15:00:00.000Z'));
    const { calls } = serve(() => ({ status: 200, body: report() }));
    const { user, router } = renderApp('/admin/relatorios');
    await section('Agendamentos por dia');

    await user.click(screen.getByRole('radio', { name }));

    await waitFor(() => expect(router.state.location.search).toBe(search));
    expect(screen.getByRole('radio', { name })).toBeChecked();
    await waitFor(() => expect(lastQuery(calls)).toEqual(period));
  });

  it('prefers the calendar preset for a matching custom period', async () => {
    vi.setSystemTime(new Date('2026-11-08T15:00:00.000Z'));
    serve(() => ({ status: 200, body: report() }));
    renderApp('/admin/relatorios?de=2026-11-01&ate=2026-11-07');
    await section('Agendamentos por dia');

    expect(screen.getByRole('radio', { name: 'Este mês' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '7 dias' })).not.toBeChecked();
  });

  it('takes the default period from the São Paulo calendar near midnight UTC', async () => {
    vi.setSystemTime(new Date('2026-11-16T01:30:00.000Z'));
    const { calls } = serve(() => ({ status: 200, body: report() }));
    renderApp('/admin/relatorios');

    await section('Agendamentos por dia');

    expect(lastQuery(calls)).toEqual({ from: '2026-10-16', to: '2026-11-14' });
  });

  it('dims the previous period while the next one loads', async () => {
    const { fetchMock } = serve(() => ({ status: 200, body: report() }));
    const { user, router } = renderApp('/admin/relatorios');
    await section('Agendamentos por dia');
    fetchMock.mockImplementationOnce(() => new Promise<Response>(() => undefined));

    await user.click(screen.getByRole('radio', { name: 'Mês passado' }));

    await waitFor(() => expect(router.state.location.search).toBe('?periodo=mes-passado'));
    await waitFor(() =>
      expect(
        screen.getByRole('region', { name: 'Agendamentos por dia' }).closest('[aria-busy]'),
      ).toHaveAttribute('aria-busy', 'true'),
    );
    expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled();
  });

  it('refuses a custom period that ends before it starts', async () => {
    const { calls } = serve(() => ({ status: 200, body: report() }));
    const { user, router } = renderApp('/admin/relatorios?de=2026-03-01&ate=2026-03-31');
    await section('Agendamentos por dia');
    const requests = calls.length;
    const to = screen.getByLabelText('Até');

    await user.clear(to);
    await user.type(to, '2026-02-01');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(to).toHaveAccessibleDescription('A data final deve ser igual ou posterior à inicial.');
    expect(to).toHaveFocus();
    expect(router.state.location.search).toBe('?de=2026-03-01&ate=2026-03-31');
    expect(calls).toHaveLength(requests);
  });

  it.each([
    ['De', '1999-01-01', 'Escolha uma data dos últimos 5 anos até 1 ano à frente.'],
    ['Até', '2099-01-01', 'Escolha uma data dos últimos 5 anos até 1 ano à frente.'],
  ])('refuses a %s date of %s', async (label, value, message) => {
    const { calls } = serve(() => ({ status: 200, body: report() }));
    const { user } = renderApp('/admin/relatorios?de=2026-03-01&ate=2026-03-31');
    await section('Agendamentos por dia');
    const requests = calls.length;
    const field = screen.getByLabelText(label);

    await user.clear(field);
    await user.type(field, value);
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(field).toHaveAccessibleDescription(message);
    expect(calls).toHaveLength(requests);
  });

  it('refuses a custom period longer than the API allows', async () => {
    serve(() => ({ status: 200, body: report() }));
    const { user } = renderApp('/admin/relatorios?de=2025-01-01&ate=2025-03-31');
    await section('Agendamentos por dia');
    const to = screen.getByLabelText('Até');

    await user.clear(to);
    await user.type(to, '2026-06-01');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(to).toHaveAccessibleDescription('Escolha um período de no máximo 366 dias.');
  });

  it('reads a custom period from the URL and applies a new one', async () => {
    const { calls } = serve(() => ({ status: 200, body: report() }));
    const { user, router } = renderApp('/admin/relatorios?de=2026-01-01&ate=2026-03-31');
    await section('Agendamentos por dia');
    expect(lastQuery(calls)).toEqual({ from: '2026-01-01', to: '2026-03-31' });
    expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    const from = screen.getByLabelText('De');
    expect(from).toHaveValue('2026-01-01');

    await user.clear(from);
    await user.type(from, '2026-02-01');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    await waitFor(() => expect(router.state.location.search).toBe('?de=2026-02-01&ate=2026-03-31'));
    await waitFor(() => expect(lastQuery(calls)).toEqual({ from: '2026-02-01', to: '2026-03-31' }));
  });

  it('shows the API field error on the invalid date', async () => {
    serve(() => ({
      status: 400,
      body: {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        fields: { to: 'O período tem no máximo 366 dias.' },
      },
    }));
    renderApp('/admin/relatorios?de=2024-01-01&ate=2026-01-01');

    const to = await screen.findByLabelText('Até');
    await waitFor(() => expect(to).toHaveAccessibleDescription('O período tem no máximo 366 dias.'));
    expect(to).toHaveAttribute('aria-invalid', 'true');
    expect(to).toHaveFocus();
    expect(screen.queryByRole('region', { name: 'Agendamentos por dia' })).not.toBeInTheDocument();
  });

  it('sums consultations and exams in the period summary with the share of each outcome', async () => {
    serve(() => ({ status: 200, body: report() }));
    renderApp('/admin/relatorios');

    const summary = await section('Resumo do período');
    expect(summary.getByText('52')).toBeInTheDocument();
    expect(summary.getByRole('group', { name: 'Comparecimento' })).toHaveTextContent(
      '92,6% de comparecimento',
    );
    const outcomes = within(summary.getByRole('list', { name: 'Situação dos agendamentos' }));
    expect(outcomes.getByRole('group', { name: 'Realizados' })).toHaveTextContent(
      'Realizados2548,1% do total',
    );
    expect(outcomes.getByRole('group', { name: 'Cancelados' })).toHaveTextContent('Cancelados1325% do total');
    expect(outcomes.getByRole('group', { name: 'Faltas' })).toHaveTextContent('Faltas23,8% do total');
  });

  it('shows a dash for the attendance without completed or missed bookings', async () => {
    serve(() => ({
      status: 200,
      body: report({
        appointments: { ...counts, completed: 0, noShow: 0, noShowRate: null },
        exams: { ...counts, completed: 0, noShow: 0 },
      }),
    }));
    renderApp('/admin/relatorios');

    const summary = await section('Resumo do período');
    expect(summary.getByRole('group', { name: 'Comparecimento' })).toHaveTextContent('— de comparecimento');
  });

  it('lists the series in a paged table with the totals of the period', async () => {
    serve(() => ({ status: 200, body: report() }));
    renderApp('/admin/relatorios');

    const series = await section('Agendamentos por dia');
    expect(series.getByText('17/10/2026 a 15/11/2026')).toBeInTheDocument();
    expect(series.queryByRole('img')).not.toBeInTheDocument();
    const table = series.getByRole('table', { name: 'Agendamentos por dia' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Dia', 'Total', 'Realizados', 'Em aberto', 'Cancelados', 'Faltas']);
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent),
    ).toEqual(['14/11/202673211', '15/11/202695211', 'Total168422']);
    expect(series.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
  });

  it('labels weekly intervals', async () => {
    serve(() => ({
      status: 200,
      body: report({ period: { from: '2025-11-01', to: '2026-10-31', granularity: 'week' } }),
    }));
    renderApp('/admin/relatorios?de=2025-11-01&ate=2026-10-31');

    const series = await section('Agendamentos por semana');
    expect(series.getByRole('rowheader', { name: 'Semana de 14/11/2026' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '12 meses' })).toBeChecked();
  });

  it('breaks the bookings down by status and by who cancelled', async () => {
    serve(() => ({ status: 200, body: report() }));
    const { user } = renderApp('/admin/relatorios');

    const rows = (name: string) =>
      within(screen.getByRole('table', { name }))
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent);
    await section('Situação dos agendamentos');
    expect(rows('Agendamentos por situação')).toEqual([
      'Pendente3—',
      'Confirmado88',
      'Registro pendente22',
      'Concluída187',
      'Não compareceu2—',
      'Cancelada66',
      'Não confirmada1—',
      'Total4012',
    ]);
    await openTab(user, 'Cancelamentos por autor');
    expect(rows('Cancelamentos por autor')).toEqual([
      'Paciente42',
      'Médico10',
      'Administrador01',
      'Sistema10',
      'Não confirmada1—',
      'Total76',
    ]);
    expect(screen.getByText('Cancelamentos tardios: 2 consultas e 1 exame.')).toBeInTheDocument();
  });

  it('lists the most requested specialties and exam types', async () => {
    serve(() => ({ status: 200, body: report() }));
    const { user } = renderApp('/admin/relatorios');

    const rows = (name: string) =>
      within(screen.getByRole('table', { name }))
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent);
    await section('Mais procurados');
    expect(rows('Especialidades mais procuradas')).toEqual(['Cardiologia12', 'Dermatologia7']);
    await openTab(user, 'Exames');
    expect(rows('Exames mais procurados')).toEqual(['Hemograma9']);
  });

  it.each([
    ['Excel', 'xlsx'],
    ['PDF', 'pdf'],
  ])('exports the period in %s', async (label, format) => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:relatorio');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { calls } = serve(
      () => ({ status: 200, body: report() }),
      () => ({ status: 200, body: 'file' }),
    );
    const { user } = renderApp('/admin/relatorios');
    await section('Agendamentos por dia');

    await user.click(screen.getByRole('button', { name: label }));

    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe(
      `relatorio_2026-10-17_a_2026-11-15.${format}`,
    );
    const call = calls.find(({ url }) => url.pathname === '/api/admin/reports/export');
    expect(Object.fromEntries(call?.url.searchParams ?? [])).toEqual({
      from: '2026-10-17',
      to: '2026-11-15',
      format,
    });
    vi.restoreAllMocks();
  });

  it('announces the file being generated', async () => {
    const { fetchMock } = serve(() => ({ status: 200, body: report() }));
    const { user } = renderApp('/admin/relatorios');
    await section('Agendamentos por dia');
    fetchMock.mockImplementationOnce(() => new Promise<Response>(() => undefined));

    await user.click(screen.getByRole('button', { name: 'Excel' }));

    expect(await screen.findByRole('button', { name: 'Gerando…, Excel' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled();
  });

  it('warns when the file cannot be generated', async () => {
    serve(
      () => ({ status: 200, body: report() }),
      () => ({ status: 500 }),
    );
    const { user } = renderApp('/admin/relatorios');
    await section('Agendamentos por dia');

    await user.click(screen.getByRole('button', { name: 'PDF' }));

    expect(await screen.findByText('Algo deu errado. Tente de novo em instantes.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'PDF' })).toBeEnabled();
  });

  it('shows the empty state for a period without bookings', async () => {
    serve(() => ({ status: 200, body: emptyReport() }));
    renderApp('/admin/relatorios');

    expect(await screen.findByText('Nenhum agendamento no período')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Agendamentos por dia' })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '30 dias' })).toBeInTheDocument();
  });

  it('shows the error and loads again on retry', async () => {
    let available = false;
    serve(() => (available ? { status: 200, body: report() } : { status: 500 }));
    const { user } = renderApp('/admin/relatorios');
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    available = true;

    await user.click(retry);

    expect(await section('Agendamentos por dia')).toBeTruthy();
  });
  it('ranks the doctors and breaks the bookings down by unit', async () => {
    const { calls } = serve(() => ({ status: 200, body: report() }));
    renderApp('/admin/relatorios?periodo=7');

    const rows = (name: string) =>
      within(screen.getByRole('table', { name }))
        .getAllByRole('row')
        .map((row) => row.textContent);
    await section('Médicos com mais agendamentos');
    expect(rows('Médicos com mais agendamentos')).toEqual([
      'MédicoAgendamentosRealizadosFaltasCancelados',
      'Dra. Ana Ferreira201423',
      'Dr. Bruno Lima11801',
    ]);
    expect(rows('Agendamentos por unidade')).toEqual([
      'UnidadeTotalConsultasExamesRealizadosFaltasCancelados',
      'Unidade Centro342592025',
    ]);
    expect(
      calls
        .filter((call) => call.url.pathname === '/api/admin/reports/insights')
        .map(({ url }) => `${url.searchParams.get('from')}|${url.searchParams.get('to')}`),
    ).toContain('2026-11-08|2026-11-14');
  });

  it('shows the new accounts and the reschedules in the summary', async () => {
    serve(() => ({ status: 200, body: report() }));
    renderApp('/admin/relatorios');

    const summary = await section('Resumo do período');
    const signups = await summary.findByRole('group', { name: 'Novas contas' });
    expect(signups).toHaveTextContent('Novas contas18cadastradas no período');
    expect(summary.getByRole('group', { name: 'Reagendamentos' })).toHaveTextContent(
      'Reagendamentos9em 6 agendamentos',
    );
  });

  it('explains when no doctor or unit had bookings', async () => {
    serve(
      () => ({ status: 200, body: report() }),
      undefined,
      () => ({ status: 200, body: adminInsights({ doctors: [], units: [] }) }),
    );
    renderApp('/admin/relatorios');

    expect(
      await (await section('Médicos com mais agendamentos')).findByText('Nenhuma consulta no período.'),
    ).toBeInTheDocument();
    expect(
      (await section('Agendamentos por unidade')).getByText('Nenhum agendamento no período.'),
    ).toBeInTheDocument();
  });

  it('keeps the report when the insights fail and loads them again on retry', async () => {
    let available = false;
    serve(
      () => ({ status: 200, body: report() }),
      undefined,
      () => (available ? { status: 200, body: adminInsights() } : { status: 500 }),
    );
    const { user } = renderApp('/admin/relatorios');
    await section('Agendamentos por dia');
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    available = true;

    await user.click(retry);

    expect(await section('Médicos com mais agendamentos')).toBeTruthy();
  });

  it('lists occupancy, satisfaction, lead time and recent comments in paged tables', async () => {
    serve(() => ({ status: 200, body: report() }));
    renderApp('/admin/relatorios');

    const occupancy = within(
      await screen.findByRole('region', { name: 'Ocupação da grade e faltas' }, { timeout: 10_000 }),
    );
    const doctors = within(occupancy.getByRole('table', { name: /Médicos/ }));
    expect(doctors.getByRole('rowheader', { name: 'Dra. Ana Ferreira' })).toBeVisible();
    expect(
      doctors
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
        .slice(0, 7),
    ).toEqual(['40', '30', '75%', '2', '7,7%', '3', '1']);
    expect(doctors.getByRole('columnheader', { name: 'Aguardando registro' })).toBeVisible();
    const satisfaction = await section('Satisfação');
    expect(within(satisfaction.getByRole('table', { name: /Médicos/ })).getAllByRole('row')).toHaveLength(2);
    expect(satisfaction.getAllByText('Pontualidade e Clareza')[0]).toBeVisible();
    const lead = await section('Antecedência média');
    expect(lead.getByText('Exames')).toBeVisible();
    const comments = await section('Comentários recentes');
    expect(comments.getByText('Atendimento excelente.')).toBeVisible();
    expect(comments.getByRole('img', { name: 'Nota 5 de 5' })).toBeVisible();
    expect(comments.getByText('Dra. Ana Ferreira · Unidade Centro')).toBeVisible();
  });
});
