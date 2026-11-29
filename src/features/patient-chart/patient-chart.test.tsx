import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  appointmentEntry,
  careRecordEntries,
  CHART_PATIENT,
  chartRoutes,
  patientSummary,
  timelinePage,
} from '@/test/patient-chart-fixtures';
import { renderApp, serveApi } from '@/test/render-app';

const PAGE = `/medico/pacientes/${CHART_PATIENT}`;
const RESULTS = `/api/doctor/patients/${CHART_PATIENT}/exam-results`;

const serve = (routes: Parameters<typeof chartRoutes>[0] = {}) =>
  serveApi(['doctor'], {
    ...chartRoutes(routes),
    [RESULTS]: () => ({ status: 200, body: { items: [], page: 1, pageSize: 10, total: 0 } }),
  });

describe('patient chart', { timeout: 15_000 }, () => {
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
      screen.getByText(/Evolução de Peso: 01\/10\/2026 74,5 kg, 10\/11\/2026 72,4 kg/),
    ).toBeInTheDocument();
  });

  it('shows only the age when the patient has not given the sex or the CPF yet', async () => {
    const patient = { ...patientSummary().patient, sex: null, cpf: null };
    serve({ summary: () => ({ status: 200, body: patientSummary({ patient }) }) });
    renderApp(PAGE);

    const header = await screen.findByRole('region', { name: 'Dados do paciente' });
    expect(await within(header).findByText('35 anos')).toBeVisible();
    expect(within(header).queryByText(/CPF/)).not.toBeInTheDocument();
  });

  it('lists the timeline newest first with a description for each type', async () => {
    serve();
    renderApp(PAGE);

    const timeline = await screen.findByRole('region', { name: 'Linha do tempo do paciente' });
    const items = within(timeline).getAllByRole('article');
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Cardiologia · Rotina'),
      expect.stringContaining('Resultado de Hemograma'),
      expect.stringContaining('Unidade Central'),
      expect.stringContaining('121/79 mmHg · 72,4 kg'),
      expect.stringContaining('Motivo: Agenda bloqueada'),
    ]);
    expect(items[0]).toHaveTextContent('Com você');
    expect(items[0]).toHaveTextContent('Presença confirmada');
    expect(within(timeline).getByRole('heading', { name: /novembro de 2026/i })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Linha do tempo' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows the visit records with their author, status and an expandable summary of the note', async () => {
    serve({ timeline: () => ({ status: 200, body: timelinePage(careRecordEntries) }) });
    const { user } = renderApp(PAGE);

    const timeline = await screen.findByRole('region', { name: 'Linha do tempo do paciente' });
    const items = within(timeline).getAllByRole('article');
    expect(items).toHaveLength(3);
    const [followUp, request, note] = items as [HTMLElement, HTMLElement, HTMLElement];
    expect(followUp).toHaveTextContent('Retorno em Cardiologia');
    expect(followUp).toHaveTextContent('Até 20/12/2026 · Por você');
    expect(followUp).toHaveTextContent('Em aberto');
    expect(request).toHaveTextContent('Pedido de Hemograma');
    expect(request).toHaveTextContent('Jejum de 8 horas');
    expect(request).toHaveTextContent('Agendado');
    expect(note).toHaveTextContent('Registro de atendimento · Cardiologia');
    expect(within(note).queryByText('Dor no peito ao subir escadas')).not.toBeInTheDocument();

    const toggle = within(note).getByRole('button', { name: 'Ver registro' });
    await user.click(toggle);

    expect(within(note).getByRole('button', { name: 'Ocultar registro' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(within(note).getByText('Queixa principal')).toBeVisible();
    expect(within(note).getByText('Dor no peito ao subir escadas')).toBeVisible();
    expect(within(note).getByText('Caminhar 30 minutos por dia')).toBeVisible();
    expect(within(note).queryByText('Achados do exame')).not.toBeInTheDocument();

    await user.click(within(note).getByRole('button', { name: 'Ocultar registro' }));

    expect(within(note).getByRole('button', { name: 'Ver registro' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await waitFor(() => expect(within(note).queryByText('Queixa principal')).not.toBeInTheDocument());
  });

  it('pages through the timeline with the cursor in the card footer', async () => {
    const { calls } = serve({
      timeline: (_method, _body, url) =>
        url.searchParams.get('cursor') === 'c2'
          ? { status: 200, body: timelinePage([appointmentEntry('old', '2025-01-10T13:00:00.000Z')]) }
          : { status: 200, body: timelinePage(undefined, 'c2') },
    });
    const { user, router } = renderApp(PAGE);

    const pages = await screen.findByRole('navigation', { name: 'Páginas da linha do tempo' });
    await user.click(within(pages).getByRole('button', { name: 'Página 2' }));

    expect(router.state.location.search).toBe('?pagina=2');
    expect(await screen.findByText(/janeiro de 2025/i)).toBeVisible();
    expect(calls.at(-1)?.url.searchParams.get('cursor')).toBe('c2');
    expect(calls.at(-1)?.url.searchParams.get('limit')).toBe('10');
  });

  it('switches to the exams tab through the URL', async () => {
    serve();
    const { user, router } = renderApp(PAGE);

    await user.click(await screen.findByRole('tab', { name: 'Exames' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${PAGE}/exames`));
    expect(await screen.findByText('Nenhum resultado de exame')).toBeVisible();
  });

  it('shows an empty timeline and a missing measurement', async () => {
    serve({
      summary: () => ({
        status: 200,
        body: patientSummary({
          metrics: { bloodPressure: null, weight: null },
          series: { bloodPressure: [], weight: [] },
        }),
      }),
      timeline: () => ({ status: 200, body: timelinePage([]) }),
    });
    renderApp(PAGE);

    expect(await screen.findByText('Nada no histórico ainda')).toBeVisible();
    expect(screen.getByRole('region', { name: 'Peso' })).toHaveTextContent('Sem registro');
  });

  it('explains a missing care link without showing patient data', async () => {
    serve({ summary: () => ({ status: 403, body: { code: 'FORBIDDEN_NO_LINK', message: 'x' } }) });
    renderApp(PAGE);

    expect(await screen.findByText('Histórico indisponível')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Linha do tempo do paciente' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para a agenda' })).toHaveAttribute(
      'href',
      '/medico/agenda',
    );
  });
});
