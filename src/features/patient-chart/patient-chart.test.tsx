import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DESKTOP_QUERY } from '@hooks/useMediaQuery';
import { stubMatchMedia } from '@/test/match-media';
import {
  appointmentEncounter,
  CHART_PATIENT,
  chartRoutes,
  encounterPage,
  patientSummary,
} from '@/test/patient-chart-fixtures';
import { renderApp, serveApi } from '@/test/render-app';

const PAGE = `/medico/pacientes/${CHART_PATIENT}`;
const VISITS = `${PAGE}/atendimentos`;
const RESULTS = `/api/doctor/patients/${CHART_PATIENT}/exam-results`;

const serve = (routes: Parameters<typeof chartRoutes>[0] = {}) =>
  serveApi(['doctor'], {
    ...chartRoutes(routes),
    [RESULTS]: () => ({ status: 200, body: { items: [], page: 1, pageSize: 10, total: 0 } }),
  });

describe('patient chart', { timeout: 15_000 }, () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the header, the contact actions, the counts and the metric trends', async () => {
    serve();
    renderApp(PAGE);

    expect(await screen.findByRole('heading', { level: 1, name: 'Andreia Soares' })).toBeVisible();
    const header = screen.getByRole('region', { name: 'Dados do paciente' });
    expect(within(header).getByText('Feminino · 35 anos')).toBeVisible();
    expect(within(header).getByText('CPF ***.982.247-**')).toBeVisible();
    expect(within(header).getByRole('link', { name: 'Ligar' })).toHaveAttribute('href', 'tel:+5511987654321');
    expect(within(header).getByRole('link', { name: 'E-mail' })).toHaveAttribute(
      'href',
      'mailto:andreia@email.com',
    );
    expect(within(header).getByRole('list', { name: 'Consultas na clínica' })).toHaveTextContent(
      '4 concluídas1 falta1 próxima',
    );
    expect(screen.getByRole('region', { name: 'Pressão' })).toHaveTextContent('121/79 mmHg');
    expect(screen.getByRole('region', { name: 'Peso' })).toHaveTextContent('72,4 kg');
    expect(
      screen.getByText(/Evolução de Peso: 01\/10\/2026 74,5 kg e 10\/11\/2026 72,4 kg/),
    ).toBeInTheDocument();
  });

  it('adds the visits awaiting the record to the counts only when there are some', async () => {
    const counts = { completed: 4, noShow: 1, upcoming: 1, awaitingRecord: 2 };
    serve({ summary: () => ({ status: 200, body: patientSummary({ counts }) }) });
    renderApp(PAGE);

    const header = await screen.findByRole('region', { name: 'Dados do paciente' });
    expect(await within(header).findByRole('list', { name: 'Consultas na clínica' })).toHaveTextContent(
      '4 concluídas1 falta2 registros pendentes1 próxima',
    );
  });

  it('shows only the age when the patient has not given the sex or the CPF yet', async () => {
    const patient = { ...patientSummary().patient, sex: null, cpf: null };
    serve({ summary: () => ({ status: 200, body: patientSummary({ patient }) }) });
    renderApp(PAGE);

    const header = await screen.findByRole('region', { name: 'Dados do paciente' });
    expect(await within(header).findByText('35 anos')).toBeVisible();
    expect(within(header).queryByText(/CPF/)).not.toBeInTheDocument();
  });

  it('lists one card per encounter newest first, grouped by month', async () => {
    serve();
    renderApp(VISITS);

    const list = await screen.findByRole('region', { name: 'Atendimentos do paciente' });
    const items = await within(list).findAllByRole('article');
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Cardiologia · Rotina'),
      expect.stringContaining('Hemograma'),
      expect.stringContaining('Dra. Helena Prado'),
      expect.stringContaining('Cancelada'),
      expect.stringContaining('Dr. Carlos Mendes'),
    ]);
    expect(items[0]).toHaveTextContent('Com você');
    expect(items[0]).toHaveTextContent('Presença confirmada');
    expect(within(list).getByRole('heading', { name: /novembro de 2026/i })).toBeVisible();
    expect(within(list).getByRole('heading', { name: /outubro de 2026/i })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Atendimentos' })).toHaveAttribute('aria-selected', 'true');
  });

  const openEncounter = async (index: number) => {
    const { user } = renderApp(VISITS);
    const list = await screen.findByRole('region', { name: 'Atendimentos do paciente' });
    const item = (await within(list).findAllByRole('article'))[index] as HTMLElement;
    await user.click(within(item).getByRole('button'));
    return { user, item, panel: await screen.findByRole('dialog', { name: 'Detalhes do atendimento' }) };
  };

  it('summarizes an encounter with badges and opens the note and the linked items in a panel', async () => {
    serve();
    const { user, item, panel } = await openEncounter(2);

    expect(
      within(within(item).getByRole('list', { name: 'Registros do atendimento' }))
        .getAllByRole('listitem')
        .map((badge) => badge.textContent),
    ).toEqual(['Evolução', '1 exame', 'Retorno', '1 documento', 'Medidas']);
    expect(within(item).queryByText('Dor no peito ao subir escadas')).not.toBeInTheDocument();
    expect(within(panel).getByRole('heading', { name: 'Cardiologia · Rotina' })).toBeVisible();
    expect(within(panel).getByText('Dra. Helena Prado')).toBeVisible();
    expect(within(panel).getByText('Queixa principal')).toBeVisible();
    expect(within(panel).getByText('Dor no peito ao subir escadas')).toBeVisible();
    expect(within(panel).queryByText('Achados do exame')).not.toBeInTheDocument();
    expect(within(panel).getByRole('heading', { name: 'Exames pedidos' })).toBeVisible();
    expect(within(panel).getByText('Jejum de 8 horas')).toBeVisible();
    expect(within(panel).getByText('Agendado')).toBeVisible();
    expect(within(panel).getByText('Até 20/12/2026')).toBeVisible();
    expect(within(panel).getByText('Em aberto')).toBeVisible();
    expect(within(panel).getByText('Atestado')).toBeVisible();
    expect(within(panel).getByText('121/79 mmHg')).toBeVisible();
    expect(within(panel).getByText('72,4 kg')).toBeVisible();
    expect(within(panel).queryByRole('link', { name: 'Abrir na agenda' })).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Fechar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens an own upcoming appointment with a link to it on the agenda', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-29T12:00:00.000Z'));
    serve();
    const { panel } = await openEncounter(0);

    expect(within(panel).getByText('Nenhum registro nesta consulta ainda.')).toBeVisible();
    expect(within(panel).getByRole('link', { name: 'Abrir na agenda' })).toHaveAttribute(
      'href',
      '/medico/agenda?dia=2026-11-25&consulta=a1',
    );
  });

  it('leaves out the agenda link for an own appointment older than the agenda reaches', async () => {
    serve({
      encounters: () => ({
        status: 200,
        body: encounterPage([appointmentEncounter('old', '2020-03-10T13:00:00.000Z', { own: true })]),
      }),
    });
    const { panel } = await openEncounter(0);

    expect(within(panel).queryByRole('link', { name: 'Abrir na agenda' })).not.toBeInTheDocument();
  });

  it('opens an exam with the unit and a link to the results', async () => {
    serve();
    const { panel } = await openEncounter(1);

    expect(within(panel).getByText('Unidade Central')).toBeVisible();
    expect(within(panel).getByText('Resultado recebido em 20/11/2026')).toBeVisible();
    expect(within(panel).getByRole('link', { name: 'Ver resultados' })).toHaveAttribute(
      'href',
      `${PAGE}/exames?vista=resultados`,
    );
  });

  it('shows who cancelled and why, without an agenda link', async () => {
    serve();
    const { panel } = await openEncounter(3);

    expect(within(panel).getByText('Motivo: Agenda bloqueada')).toBeVisible();
    expect(within(panel).queryByRole('link', { name: 'Abrir na agenda' })).not.toBeInTheDocument();
  });

  it('explains that the records of a restricted appointment are hidden', async () => {
    serve();
    const { panel } = await openEncounter(4);

    expect(
      within(panel).getByText(
        'Os registros desta consulta só aparecem para quem atendeu o paciente nos últimos 30 dias.',
      ),
    ).toBeVisible();
    expect(within(panel).queryByText('Nenhum registro nesta consulta ainda.')).not.toBeInTheDocument();
  });

  it('keeps the first encounter open beside the list on wide screens', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    serve();
    const { user, router } = renderApp(VISITS);

    const panel = await screen.findByRole('complementary', { name: 'Detalhes do atendimento' });
    expect(within(panel).getByRole('heading', { name: 'Cardiologia · Rotina' })).toBeVisible();

    const list = screen.getByRole('region', { name: 'Atendimentos do paciente' });
    const exam = within(list).getAllByRole('article')[1] as HTMLElement;
    await user.click(within(exam).getByRole('button'));

    expect(router.state.location.search).toBe('?atendimento=e1');
    expect(within(exam).getByRole('button')).toHaveAttribute('aria-current', 'true');
    expect(
      within(screen.getByRole('complementary', { name: 'Detalhes do atendimento' })).getByRole('heading', {
        name: 'Hemograma',
      }),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('filters the encounters through the URL and explains an empty filter', async () => {
    const { calls } = serve({
      encounters: (_method, _body, url) =>
        url.searchParams.get('filter') === 'mine'
          ? { status: 200, body: encounterPage([]) }
          : { status: 200, body: encounterPage() },
    });
    const { user, router } = renderApp(`${VISITS}?pagina=2`);

    await user.click(await screen.findByRole('radio', { name: 'Meus' }));

    expect(router.state.location.search).toBe('?filtro=meus');
    expect(await screen.findByText('Nada neste filtro')).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Meus' })).toBeChecked();
    expect(calls.at(-1)?.url.searchParams.get('filter')).toBe('mine');
    expect(calls.at(-1)?.url.searchParams.has('cursor')).toBe(false);
  });

  it('pages through the encounters with the cursor in the card footer', async () => {
    const { calls } = serve({
      encounters: (_method, _body, url) =>
        url.searchParams.get('cursor') === 'c2'
          ? { status: 200, body: encounterPage([appointmentEncounter('old', '2025-01-10T13:00:00.000Z')]) }
          : { status: 200, body: encounterPage(undefined, 'c2') },
    });
    const { user, router } = renderApp(VISITS);

    const pages = await screen.findByRole('navigation', { name: 'Páginas de atendimentos' });
    await user.click(within(pages).getByRole('button', { name: 'Página 2' }));

    expect(router.state.location.search).toBe('?pagina=2');
    expect(await screen.findByText(/janeiro de 2025/i)).toBeVisible();
    expect(calls.at(-1)?.url.searchParams.get('cursor')).toBe('c2');
    expect(calls.at(-1)?.url.searchParams.get('limit')).toBe('10');
    expect(calls.at(-1)?.url.searchParams.get('filter')).toBe('all');
  });

  it('offers a retry when the encounters fail to load', async () => {
    let fail = true;
    serve({
      encounters: () =>
        fail
          ? { status: 500, body: { code: 'INTERNAL_ERROR', message: 'x' } }
          : { status: 200, body: encounterPage() },
    });
    const { user } = renderApp(VISITS);

    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    fail = false;
    await user.click(retry);

    expect(await screen.findByText('Dra. Helena Prado')).toBeVisible();
  });

  it('switches to the exams tab through the URL', async () => {
    serve();
    const { user, router } = renderApp(PAGE);

    await user.click(await screen.findByRole('tab', { name: 'Exames' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${PAGE}/exames`));
    expect(await screen.findByRole('region', { name: 'Exames do paciente' })).toBeVisible();
  });

  it('shows empty encounters and a missing measurement', async () => {
    serve({
      summary: () => ({
        status: 200,
        body: patientSummary({
          metrics: { bloodPressure: null, weight: null },
          series: { bloodPressure: [], weight: [] },
        }),
      }),
      encounters: () => ({ status: 200, body: encounterPage([]) }),
    });
    renderApp(VISITS);

    expect(await screen.findByText('Nenhum atendimento ainda')).toBeVisible();
    expect(screen.getByRole('region', { name: 'Peso' })).toHaveTextContent('Sem registro');
  });

  it('explains a missing care link without showing patient data', async () => {
    serve({ summary: () => ({ status: 403, body: { code: 'FORBIDDEN_NO_LINK', message: 'x' } }) });
    renderApp(PAGE);

    expect(await screen.findByText('Histórico indisponível')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Atendimentos do paciente' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para a agenda' })).toHaveAttribute(
      'href',
      '/medico/agenda',
    );
  });
});
