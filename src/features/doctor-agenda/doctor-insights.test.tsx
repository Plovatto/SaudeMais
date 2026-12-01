import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { serve } from '@/test/doctor-fixtures';
import { renderApp } from '@/test/render-app';

const insightsSection = () => screen.findByRole('region', { name: 'Seus indicadores' });

describe('doctor insights', { timeout: 15_000 }, () => {
  it('pairs every figure with a delta chip and the period comparison', async () => {
    serve({});
    renderApp('/medico/indicadores');

    const section = await insightsSection();
    const tile = (name: string) => within(section).getByRole('region', { name });
    await waitFor(() => expect(tile('Consultas concluídas')).toHaveTextContent('16'));
    expect(tile('Consultas concluídas')).toHaveTextContent('+33,3%');
    expect(tile('Taxa de faltas')).toHaveTextContent('11,1%');
    expect(tile('Taxa de faltas')).toHaveTextContent('2 faltas');
    expect(tile('Taxa de cancelamento')).toHaveTextContent('Paciente 5% · Você 5%');
    expect(tile('Tempo para confirmar')).toHaveTextContent('5,5 h');
    expect(tile('Ocupação da agenda')).toHaveTextContent('18 de 24 horários');
    expect(tile('Pacientes novos')).toHaveTextContent('10 de retorno');
    expect(within(section).getByText('Comparado com os 30 dias anteriores')).toBeVisible();
  });

  it('summarizes the indicators on the home and links to the full page', async () => {
    serve({});
    const { user, router } = renderApp('/medico');

    const section = await insightsSection();
    await waitFor(() => expect(section).toHaveTextContent('16'));
    expect(section).toHaveTextContent('Taxa de faltas');
    expect(section).toHaveTextContent('Ocupação da agenda');
    expect(section).toHaveTextContent('Pacientes novos');
    expect(section).not.toHaveTextContent('Tempo para confirmar');
    await user.click(within(section).getByRole('link', { name: 'Ver todos' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/medico/indicadores'));
  });

  it('changes the period with the segmented control and asks the API again', async () => {
    const { calls } = serve({});
    const { user, router } = renderApp('/medico/indicadores');

    const section = await insightsSection();
    await user.click(within(section).getByRole('radio', { name: '7 dias' }));

    await waitFor(() =>
      expect(
        calls.some(
          (call) => call.url.pathname === '/api/doctor/insights' && call.url.searchParams.get('days') === '7',
        ),
      ).toBe(true),
    );
    expect(router.state.location.search).toBe('?indicadores=7');
    expect(within(section).getByText('Comparado com os 7 dias anteriores')).toBeVisible();
  });
});
