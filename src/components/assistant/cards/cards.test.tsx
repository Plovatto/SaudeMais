import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AssistantCard } from '../assistant-types';
import { AssistantCards } from './AssistantCards';
import { CardActionsContext, type CardActions } from './card-context';

function renderCards(cards: AssistantCard[], overrides: Partial<CardActions> = {}) {
  const actions: CardActions = {
    run: vi.fn(),
    isBusy: () => false,
    resolve: vi.fn(),
    resolving: undefined,
    locked: false,
    ...overrides,
  };
  render(
    <CardActionsContext value={actions}>
      <AssistantCards cards={cards} />
    </CardActionsContext>,
  );
  return actions;
}

const period = { from: '2026-11-01', to: '2026-11-30' };

describe('assistant cards', () => {
  it('shows a metric with the change colored by what is better', () => {
    renderCards([
      {
        type: 'metric',
        title: 'Faltas',
        format: 'count',
        value: 12,
        current: period,
        previous: { from: '2026-10-01', to: '2026-10-31', value: 8 },
        delta: { absolute: 4, percent: 50 },
        better: 'down',
      },
    ]);
    const metric = within(screen.getByRole('region', { name: 'Faltas' }));
    const delta = metric.getByText('+50%');
    expect(delta.className).toContain('text-danger-text');
    expect(screen.getByText(/Antes: 8/)).toBeVisible();
  });

  it('reads percent metrics on a 0 to 100 scale with the change in points', () => {
    renderCards([
      {
        type: 'metric',
        title: 'Taxa de faltas',
        format: 'percent',
        value: 12.5,
        current: period,
        delta: { absolute: -2.5, percent: -16.7 },
        better: 'down',
      },
    ]);
    const metric = within(screen.getByRole('region', { name: 'Taxa de faltas' }));
    expect(metric.getByText('12,5%')).toBeVisible();
    expect(metric.getByText('−2,5 p.p.').className).toContain('text-success-text');
  });

  it('shows a relative change for counts and the raw change when there is no previous value', () => {
    renderCards([
      {
        type: 'metric',
        title: 'Consultas',
        format: 'count',
        value: 110,
        current: period,
        delta: { absolute: -10, percent: -8.3 },
        better: 'up',
      },
      {
        type: 'metric',
        title: 'Exames',
        format: 'count',
        value: 5,
        current: period,
        delta: { absolute: 5, percent: null },
        better: 'up',
      },
    ]);
    expect(within(screen.getByRole('region', { name: 'Consultas' })).getByText('−8,3%')).toBeVisible();
    expect(within(screen.getByRole('region', { name: 'Exames' })).getByText('+5')).toBeVisible();
  });

  it('lists items with badges and runs their buttons', async () => {
    const actions = renderCards([
      {
        type: 'list',
        title: 'Próximas consultas',
        items: [
          {
            id: 'b1',
            title: 'Cardiologia',
            subtitle: 'Dra. Joana',
            badge: { label: 'Confirmada', tone: 'success' },
            buttons: [{ label: 'Remarcar', action: { type: 'prompt', text: 'Remarcar cardiologia' } }],
          },
          { id: 'b2', title: 'Dermatologia', badge: { label: 'Cancelada', tone: 'error' } },
        ],
      },
    ]);
    expect(screen.getByText('Confirmada')).toBeVisible();
    expect(screen.getByText('Cancelada')).toHaveClass('text-danger-text');
    await userEvent.click(screen.getByRole('button', { name: 'Remarcar' }));
    expect(actions.run).toHaveBeenCalledWith({ type: 'prompt', text: 'Remarcar cardiologia' });
  });

  it('shows the empty text of a list', () => {
    renderCards([{ type: 'list', title: 'Resultados', items: [], empty: 'Nenhum resultado ainda.' }]);
    expect(screen.getByText('Nenhum resultado ainda.')).toBeVisible();
  });

  it('formats table cells by column', () => {
    renderCards([
      {
        type: 'table',
        title: 'Ocupação',
        columns: [
          { key: 'unit', label: 'Unidade' },
          { key: 'rate', label: 'Taxa', format: 'percent' },
        ],
        rows: [{ unit: 'Centro', rate: 75 }],
      },
    ]);
    const table = screen.getByRole('table', { name: 'Ocupação' });
    expect(within(table).getByText('75%')).toBeVisible();
  });

  it('signs the change columns of a table', () => {
    renderCards([
      {
        type: 'table',
        title: 'Faltas por especialidade',
        columns: [
          { key: 'label', label: 'Especialidade' },
          { key: 'value', label: 'Faltas', format: 'count' },
          { key: 'change', label: 'Variação', format: 'count' },
          { key: 'rate', label: 'Taxa', format: 'percent' },
          { key: 'changeRate', label: 'Variação da taxa', format: 'percent' },
          { key: 'changePercent', label: 'Variação %', format: 'percent' },
        ],
        rows: [
          { label: 'Dermatologia', value: 14, change: 5, rate: 18.2, changeRate: 6.8, changePercent: 59.6 },
          { label: 'Cardiologia', value: 9, change: -2, rate: 11.1, changeRate: -1.2, changePercent: -9.8 },
        ],
      },
    ]);
    const table = screen.getByRole('table', { name: 'Faltas por especialidade' });
    expect(within(table).getByText('+5')).toBeVisible();
    expect(within(table).getByText('−2')).toBeVisible();
    expect(within(table).getByText('+6,8 p.p.')).toBeVisible();
    expect(within(table).getByText('−9,8%')).toBeVisible();
  });

  it('describes a chart as a table for screen readers', () => {
    renderCards([
      {
        type: 'chart',
        title: 'Consultas por semana',
        kind: 'line',
        format: 'count',
        series: [
          {
            label: 'Consultas',
            points: [
              { label: 'S1', value: 10 },
              { label: 'S2', value: 14 },
            ],
          },
        ],
      },
    ]);
    const table = screen.getByRole('table', { name: 'Consultas por semana' });
    expect(within(table).getByRole('rowheader', { name: 'S2' })).toBeInTheDocument();
    expect(within(table).getByText('14')).toBeInTheDocument();
  });

  it('turns an insight into a question', async () => {
    const actions = renderCards([
      {
        type: 'insights',
        period,
        items: [
          {
            tone: 'negative',
            title: 'Mais faltas',
            text: 'Subiram 20%.',
            prompt: 'Por que as faltas subiram?',
          },
        ],
      },
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Perguntar sobre isso' }));
    expect(actions.run).toHaveBeenCalledWith({ type: 'prompt', text: 'Por que as faltas subiram?' });
  });

  it('shows the state of a confirmation that is already resolved', () => {
    renderCards([{ type: 'confirm', actionId: 'a1', title: 'Marcar folga', fields: [], state: 'expired' }]);
    expect(screen.getByText('Expirado')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
  });
});
