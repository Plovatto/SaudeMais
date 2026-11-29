import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminInsights, adminReport, emptyReport, reportCounts } from '@/test/admin-report';
import { renderApp, serveApi, type MockResponse } from '@/test/render-app';

const counts = { patients: 1234, doctors: 61, appointmentsToday: 24 };

const CURRENT_FROM = '2026-10-16';

const previousReport = adminReport({ appointments: { ...reportCounts, completed: 10, noShowRate: 0.2 } });

interface Responders {
  report?: (url: URL) => MockResponse;
  home?: () => MockResponse;
  insights?: (url: URL) => MockResponse;
}

const serve = ({ report, home, insights }: Responders = {}) =>
  serveApi(['admin'], {
    '/api/admin/home': () => home?.() ?? { status: 200, body: counts },
    '/api/admin/reports/insights': (_method, _body, url) =>
      insights?.(url) ?? { status: 200, body: adminInsights() },
    '/api/admin/reports': (_method, _body, url) =>
      report?.(url) ??
      (url.searchParams.get('from') === CURRENT_FROM || url.searchParams.get('from') === '2026-11-08'
        ? { status: 200, body: adminReport() }
        : { status: 200, body: previousReport }),
  });

const reportQueries = (calls: ReturnType<typeof serve>['calls']) =>
  calls
    .filter((call) => call.url.pathname === '/api/admin/reports')
    .map(({ url }) => `${url.searchParams.get('from')}|${url.searchParams.get('to')}`);

const tile = async (name: string) => within(await screen.findByRole('region', { name }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-15T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('admin panel', () => {
  it('shows the last 30 full days against the 30 days before', async () => {
    const { calls } = serve();
    renderApp('/admin');

    expect(await screen.findByRole('heading', { level: 1, name: 'Painel' })).toBeInTheDocument();
    expect(screen.getByText('Visão geral da clínica · 16/10/2026 a 14/11/2026')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '30 dias' })).toBeChecked();

    const done = await tile('Realizados');
    expect(await done.findByText('25')).toBeInTheDocument();
    expect(await done.findByText('+47,1%')).toBeInTheDocument();
    expect(done.getByText('vs. 30 dias anteriores')).toBeInTheDocument();
    const attendance = await tile('Comparecimento');
    expect(attendance.getByText('92,6%')).toBeInTheDocument();
    expect(attendance.getByText('+3,1 p.p.')).toBeInTheDocument();
    const cancelled = await tile('Cancelamentos');
    expect(cancelled.getByText('25%')).toBeInTheDocument();
    expect(cancelled.getByText('0 p.p.')).toBeInTheDocument();
    expect(reportQueries(calls)).toEqual(
      expect.arrayContaining(['2026-10-16|2026-11-14', '2026-09-16|2026-10-15']),
    );
  });

  it('switches the period from the segmented control', async () => {
    const { calls } = serve();
    const { user, router } = renderApp('/admin');
    await tile('Realizados');

    await user.click(screen.getByRole('radio', { name: '7 dias' }));

    await waitFor(() => expect(router.state.location.search).toBe('?periodo=7'));
    expect(router.state.historyAction).toBe('REPLACE');
    expect(screen.getByRole('radio', { name: '7 dias' })).toBeChecked();
    expect(screen.getByText('Visão geral da clínica · 08/11/2026 a 14/11/2026')).toBeInTheDocument();
    await waitFor(() =>
      expect(reportQueries(calls)).toEqual(
        expect.arrayContaining(['2026-11-08|2026-11-14', '2026-11-01|2026-11-07']),
      ),
    );
  });

  it('moves through the periods with the arrow keys', async () => {
    serve();
    const { user, router } = renderApp('/admin');
    await tile('Realizados');
    expect(screen.getByRole('radiogroup', { name: 'Período' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: '30 dias' }));
    await user.keyboard('{ArrowRight}');

    await waitFor(() => expect(router.state.location.search).toBe('?periodo=mes'));
    expect(screen.getByRole('radio', { name: 'Este mês' })).toHaveFocus();
  });

  it('compares this month with the same days of the month before', async () => {
    const { calls } = serve({ report: () => ({ status: 200, body: adminReport() }) });
    renderApp('/admin?periodo=mes');

    await waitFor(() =>
      expect(reportQueries(calls)).toEqual(
        expect.arrayContaining(['2026-11-01|2026-11-14', '2026-10-01|2026-10-14']),
      ),
    );
    expect(await (await tile('Comparecimento')).findByText('vs. outubro')).toBeInTheDocument();
  });

  it('ends the month before on its last day when it is shorter', async () => {
    vi.setSystemTime(new Date('2026-03-31T15:00:00.000Z'));
    const { calls } = serve({ report: () => ({ status: 200, body: adminReport() }) });
    renderApp('/admin?periodo=mes');

    await waitFor(() =>
      expect(reportQueries(calls)).toEqual(
        expect.arrayContaining(['2026-03-01|2026-03-30', '2026-02-01|2026-02-28']),
      ),
    );
    expect(await (await tile('Realizados')).findByText('vs. fevereiro')).toBeInTheDocument();
  });

  it('keeps the current month on the first day of a month', async () => {
    vi.setSystemTime(new Date('2026-11-01T15:00:00.000Z'));
    const { calls } = serve({ report: () => ({ status: 200, body: adminReport() }) });
    renderApp('/admin?periodo=mes');

    await waitFor(() =>
      expect(reportQueries(calls)).toEqual(
        expect.arrayContaining(['2026-11-01|2026-11-01', '2026-10-01|2026-10-01']),
      ),
    );
    expect(await (await tile('Realizados')).findByText('vs. outubro')).toBeInTheDocument();
  });

  it('compares the last 12 full months with the 12 months before', async () => {
    const { calls } = serve({ report: () => ({ status: 200, body: adminReport() }) });
    renderApp('/admin?periodo=365');

    expect(await screen.findByText('Visão geral da clínica · 01/11/2025 a 31/10/2026')).toBeInTheDocument();
    await waitFor(() =>
      expect(reportQueries(calls)).toEqual(
        expect.arrayContaining(['2025-11-01|2026-10-31', '2024-11-01|2025-10-31']),
      ),
    );
    expect(await (await tile('Realizados')).findByText('vs. ano anterior')).toBeInTheDocument();
  });

  it('draws the rate trends without the days that had no bookings', async () => {
    const quiet = {
      start: '2026-11-13',
      total: 0,
      pending: 0,
      confirmed: 0,
      awaitingRecord: 0,
      completed: 0,
      noShow: 0,
      cancelled: 0,
      expired: 0,
    };
    serve({
      report: () => ({ status: 200, body: adminReport({ series: [quiet, ...adminReport().series] }) }),
    });
    renderApp('/admin');

    const attendance = await screen.findByRole('region', { name: 'Comparecimento' });
    await screen.findByRole('region', { name: 'Volume de agendamentos' });
    const line = attendance.querySelector('path[fill="none"]')?.getAttribute('d') ?? '';
    expect(line.match(/[MC]/g)).toEqual(['M', 'C']);
  });

  it('shows the volume chart, the status split and the most requested lists', async () => {
    serve();
    renderApp('/admin');

    const volume = within(await screen.findByRole('region', { name: 'Volume de agendamentos' }));
    expect(volume.getByText('52')).toBeInTheDocument();
    expect(volume.getByText('26')).toBeInTheDocument();
    expect(
      volume.getByRole('img', {
        name: 'Agendamentos por dia. 2 intervalos; Realizados: 8; Cancelados: 2; Faltas: 2; maior total: 7 em 15/11/2026.',
      }),
    ).toBeInTheDocument();

    const status = within(screen.getByRole('region', { name: 'Situação dos agendamentos' }));
    expect(
      status.getByRole('img', { name: 'Realizados: 48,1%, Cancelados: 25%, Faltas: 3,8%, Em aberto: 44,2%' }),
    ).toBeInTheDocument();
    expect(status.getByText('48,1%', { selector: 'div[aria-hidden] span' })).toBeInTheDocument();
    expect(status.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Realizados2548,1%',
      'Cancelados1325%',
      'Faltas23,8%',
      'Em aberto2344,2%',
    ]);

    const specialties = within(screen.getByRole('region', { name: 'Especialidades mais procuradas' }));
    expect(specialties.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Cardiologia12',
      'Dermatologia7',
    ]);
    const exams = within(screen.getByRole('region', { name: 'Exames mais procurados' }));
    expect(exams.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Hemograma9']);
  });

  it('shows the appointments of today and the active accounts', async () => {
    serve();
    renderApp('/admin');

    const today = await tile('Consultas hoje');
    expect(await today.findByText('24')).toBeInTheDocument();
    expect(today.getByText('1.234 pacientes e 61 médicos ativos')).toBeInTheDocument();
  });

  it('keeps the panel when the counts of today fail', async () => {
    serve({ home: () => ({ status: 500 }) });
    renderApp('/admin');

    const today = await tile('Consultas hoje');
    expect(await today.findByText('Não foi possível carregar.')).toBeInTheDocument();
    expect(today.getByText('—')).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Volume de agendamentos' })).toBeInTheDocument();
  });

  it('leaves out the deltas when the period before has no bookings', async () => {
    serve({
      report: (url) => ({
        status: 200,
        body: url.searchParams.get('from') === CURRENT_FROM ? adminReport() : emptyReport(),
      }),
    });
    renderApp('/admin');

    const done = await tile('Realizados');
    expect(await done.findByText('25')).toBeInTheDocument();
    await screen.findByRole('region', { name: 'Volume de agendamentos' });
    expect(done.queryByText(/%$/)).not.toBeInTheDocument();
    expect(done.queryByText('vs. 30 dias anteriores')).not.toBeInTheDocument();
  });

  it('marks the tiles as busy while the report loads', async () => {
    const { fetchMock } = serve();
    fetchMock.mockImplementation(() => new Promise<Response>(() => undefined));
    renderApp('/admin', { signedInAs: ['admin'] });

    expect(await screen.findByRole('region', { name: 'Realizados' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('region', { name: 'Volume de agendamentos' })).not.toBeInTheDocument();
  });

  it('shows the empty state for a period without bookings', async () => {
    serve({ report: () => ({ status: 200, body: emptyReport() }) });
    renderApp('/admin');

    expect(await screen.findByText('Nenhum agendamento no período')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Volume de agendamentos' })).not.toBeInTheDocument();
  });

  it('shows the error and loads the report again on retry', async () => {
    let available = false;
    serve({ report: () => (available ? { status: 200, body: adminReport() } : { status: 500 }) });
    const { user } = renderApp('/admin');
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(screen.getByText('Algo deu errado. Tente de novo em instantes.')).toBeInTheDocument();
    available = true;

    await user.click(retry);

    expect(await screen.findByRole('region', { name: 'Volume de agendamentos' })).toBeInTheDocument();
    expect(screen.queryByText('Algo deu errado. Tente de novo em instantes.')).not.toBeInTheDocument();
  });
  it('asks for the busiest hours and the lead time of the same period', async () => {
    const { calls } = serve();
    renderApp('/admin');

    await screen.findByRole('region', { name: 'Horários de maior procura' });
    const asked = calls
      .filter((call) => call.url.pathname === '/api/admin/reports/insights')
      .map(({ url }) => `${url.searchParams.get('from')}|${url.searchParams.get('to')}`);
    expect([...new Set(asked)]).toEqual(['2026-10-16|2026-11-14']);
  });

  it('shows the busiest hours as a heatmap of weekdays by clinic hours', async () => {
    serve();
    renderApp('/admin');

    const card = within(await screen.findByRole('region', { name: 'Horários de maior procura' }));
    const table = await card.findByRole('grid', { name: 'Agendamentos por dia da semana e hora de início' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual([
      'Dia',
      '8h8h às 9h',
      '9h9h às 10h',
      '10h10h às 11h',
      '11h11h às 12h',
      '12h12h às 13h',
      '13h13h às 14h',
      '14h14h às 15h',
    ]);
    expect(
      within(table)
        .getAllByRole('rowheader')
        .map((cell) => cell.textContent),
    ).toEqual(['SegSegunda', 'TerTerça', 'QuaQuarta', 'QuiQuinta', 'SexSexta', 'SábSábado']);
    const monday = within(within(table).getByRole('rowheader', { name: 'Segunda' }).closest('tr')!);
    expect(monday.getAllByRole('gridcell').map((cell) => cell.textContent)).toEqual([
      'Nenhum agendamento',
      '12 agendamentos',
      '4 agendamentos',
      'Nenhum agendamento',
      'Nenhum agendamento',
      'Nenhum agendamento',
      'Nenhum agendamento',
    ]);
    expect(card.getByText('Maior procura: Segunda, 9h às 10h, com 12 agendamentos.')).toBeInTheDocument();
  });

  it('moves through the heatmap with the arrow keys and shows each value', async () => {
    serve();
    const { user } = renderApp('/admin');
    const card = within(await screen.findByRole('region', { name: 'Horários de maior procura' }));
    const peak = await card.findByRole('gridcell', { name: '12 agendamentos' });
    expect(peak).toHaveAttribute('tabindex', '0');
    expect(card.getAllByRole('gridcell').filter((cell) => cell.tabIndex === 0)).toHaveLength(1);

    await user.click(peak);
    await user.keyboard('{ArrowRight}');

    expect(card.getByRole('gridcell', { name: '4 agendamentos' })).toHaveFocus();
    expect(card.getByText('Segunda, 10h às 11h: 4 agendamentos.')).toBeInTheDocument();

    await user.keyboard('{ArrowDown}{End}');
    expect(document.activeElement?.closest('tr')?.querySelector('th')?.textContent).toBe('TerTerça');
    expect(card.getByText('Terça, 14h às 15h: nenhum agendamento.')).toBeInTheDocument();
  });

  it('shows the counts inside the heatmap on demand', async () => {
    serve();
    const { user } = renderApp('/admin');
    const card = within(await screen.findByRole('region', { name: 'Horários de maior procura' }));
    const toggle = await card.findByRole('button', { name: 'Mostrar números' });

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(card.getByText('12', { selector: '[aria-hidden]' })).toBeInTheDocument();
  });

  it('shows how far ahead the bookings are made', async () => {
    serve();
    renderApp('/admin');

    const card = within(await screen.findByRole('region', { name: 'Antecedência dos agendamentos' }));
    expect(await card.findByText('4,2 dias')).toBeInTheDocument();
    expect(card.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Menos de 24 horas5',
      '1 a 3 dias9',
      '3 a 7 dias14',
      '7 a 14 dias7',
      '14 a 30 dias3',
      '30 dias ou mais2',
    ]);
  });

  it('shows the satisfaction trend and the schedule occupancy', async () => {
    serve();
    renderApp('/admin');

    expect(await screen.findByText('6 avaliações no período')).toBeInTheDocument();
    expect(screen.getByText('Satisfação')).toBeInTheDocument();
    expect(screen.getByText('90 de 120 vagas marcadas')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Ocupação' })).toBeInTheDocument();
  });

  it('keeps the panel when the insights fail and loads them again on retry', async () => {
    let available = false;
    serve({ insights: () => (available ? { status: 200, body: adminInsights() } : { status: 500 }) });
    const { user } = renderApp('/admin');
    await screen.findByRole('region', { name: 'Volume de agendamentos' });
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    available = true;

    await user.click(retry);

    expect(await screen.findByRole('region', { name: 'Horários de maior procura' })).toBeInTheDocument();
  });

  it('marks the busiest hours as empty when no booking is active', async () => {
    serve({ insights: () => ({ status: 200, body: adminInsights({ heatmap: [] }) }) });
    renderApp('/admin');

    const card = within(await screen.findByRole('region', { name: 'Horários de maior procura' }));
    expect(await card.findByText('Nenhum agendamento ativo no período.')).toBeInTheDocument();
    expect(card.queryByRole('grid')).not.toBeInTheDocument();
  });
});
