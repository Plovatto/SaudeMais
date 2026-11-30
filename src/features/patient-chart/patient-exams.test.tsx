import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CHART_PATIENT, chartRoutes, examPage } from '@/test/patient-chart-fixtures';
import { renderApp, serveApi } from '@/test/render-app';

const PAGE = `/medico/pacientes/${CHART_PATIENT}/exames`;
const RESULTS = `/api/doctor/patients/${CHART_PATIENT}/exam-results`;

const serve = (routes: Parameters<typeof chartRoutes>[0] = {}) =>
  serveApi(['doctor'], {
    ...chartRoutes(routes),
    [RESULTS]: () => ({ status: 200, body: { items: [], page: 1, pageSize: 10, total: 0 } }),
  });

describe('patient exams tracking', { timeout: 15_000 }, () => {
  it('lists requests and booked exams with their stage', async () => {
    serve();
    renderApp(PAGE);

    const list = await screen.findByRole('region', { name: 'Exames do paciente' });
    const [open, resulted, booked] = await within(list).findAllByRole('article');
    expect(screen.getByRole('radiogroup', { name: 'Ver exames' })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Todos' })).toBeChecked();
    expect(open).toHaveTextContent('Glicemia');
    expect(open).toHaveTextContent('Pedido por você em 22/11/2026');
    expect(open).toHaveTextContent('Jejum de 8 horas');
    expect(within(open as HTMLElement).getByText('Em aberto')).toBeVisible();
    expect(within(open as HTMLElement).getByRole('img', { name: 'Etapa 1 de 3' })).toBeInTheDocument();
    expect(resulted).toHaveTextContent('Pedido por Dra. Helena Prado em 10/11/2026');
    expect(resulted).toHaveTextContent('Resultado recebido em 20/11/2026 · Retificado, versão 2');
    expect(within(resulted as HTMLElement).getByRole('img', { name: 'Etapa 3 de 3' })).toBeInTheDocument();
    expect(booked).toHaveTextContent('Agendado sem pedido');
    expect(booked).toHaveTextContent('Unidade Central');
    expect(within(booked as HTMLElement).queryByRole('button')).not.toBeInTheDocument();
  });

  it('filters by stage through the URL', async () => {
    const { calls } = serve({
      exams: (_method, _body, url) =>
        url.searchParams.get('status') === 'requested'
          ? { status: 200, body: examPage([]) }
          : { status: 200, body: examPage() },
    });
    const { user, router } = renderApp(PAGE);

    await user.click(await screen.findByRole('radio', { name: 'Em aberto' }));

    expect(router.state.location.search).toBe('?etapa=requested');
    expect(await screen.findByText('Nada nesta etapa')).toBeVisible();
    expect(calls.at(-1)?.url.searchParams.get('status')).toBe('requested');
    expect(calls.at(-1)?.url.searchParams.get('limit')).toBe('10');
  });

  it('opens the results view from a resulted exam', async () => {
    serve();
    const { user, router } = renderApp(PAGE);

    await user.click(await screen.findByRole('button', { name: 'Ver resultados' }));

    expect(router.state.location.search).toBe('?vista=resultados');
    expect(await screen.findByText('Nenhum resultado de exame')).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Resultados' })).toBeChecked();
  });

  it('shows the results in the same filter row and goes back to a stage', async () => {
    serve();
    const { user, router } = renderApp(`${PAGE}?etapa=resulted`);

    expect(await screen.findByText('Nenhum resultado de exame')).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Resultados' })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: 'Agendados' }));

    expect(router.state.location.search).toBe('?etapa=scheduled');
    expect(await screen.findByRole('region', { name: 'Exames do paciente' })).toBeVisible();
  });

  it('explains an empty list', async () => {
    serve({ exams: () => ({ status: 200, body: examPage([]) }) });
    renderApp(PAGE);

    expect(await screen.findByText('Nenhum exame ainda')).toBeVisible();
  });
});
