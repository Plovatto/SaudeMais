import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp, serveApi } from '@/test/render-app';
import type { CarePlan } from './patient-home-api';

const home = {
  upcoming: [],
  counts: { upcoming: 0, past: 0 },
  pendingRatings: [],
  lastNotification: null,
  metrics: { bloodPressure: null, weight: null },
};

const plan = (overrides: Partial<CarePlan> = {}): CarePlan => ({
  examRequests: [
    {
      id: 'r1',
      examType: { id: 'e1', name: 'Hemograma', kind: 'lab' },
      doctor: { id: 'd1', fullName: 'Dr. Carlos Mendes' },
      requestedAt: '2026-11-19T13:00:00.000Z',
      note: 'Em jejum',
    },
  ],
  followUps: [
    {
      id: 'a1',
      doctor: { id: 'd1', fullName: 'Dr. Carlos Mendes' },
      specialty: { id: 's1', name: 'Cardiologia' },
      dueOn: '2099-12-20',
      note: null,
    },
  ],
  ...overrides,
});

const serve = (body: CarePlan) =>
  serveApi(['patient'], {
    '/api/patient/home': () => ({ status: 200, body: home }),
    '/api/patient/exam-results': () => ({ status: 200, body: { items: [], page: 1, pageSize: 3, total: 0 } }),
    '/api/patient/care-plan': () => ({ status: 200, body }),
  });

describe('pending care on the patient home', () => {
  it('lists the requested exams and the suggested follow-up with links that fill the booking', async () => {
    serve(plan());
    renderApp('/paciente');

    const card = within(await screen.findByRole('region', { name: 'Cuidados pendentes' }));
    const followUp = await card.findByRole('link', { name: /^Retorno sugerido · Cardiologia/ });
    const exam = card.getByRole('link', { name: /^Hemograma/ });

    expect(followUp).toHaveAttribute(
      'href',
      '/paciente/consultas/nova?retorno=a1&medico=d1&especialidade=s1',
    );
    expect(followUp).toHaveTextContent('Até 20/12/2099 · Dr. Carlos Mendes');
    expect(exam).toHaveAttribute('href', '/paciente/exames/novo?pedido=r1&exame=e1');
    expect(exam).toHaveTextContent('Pedido por Dr. Carlos Mendes em 19/11 · Em jejum');
  });

  it('shows four rows at a time and keeps the others on the other pages', async () => {
    const request = plan().examRequests[0]!;
    serve(
      plan({
        followUps: [],
        examRequests: Array.from({ length: 9 }, (_, index) => ({
          ...request,
          id: `r${index}`,
          examType: { ...request.examType, name: `Exame ${index}` },
        })),
      }),
    );
    const { user } = renderApp('/paciente');

    const card = within(await screen.findByRole('region', { name: 'Cuidados pendentes' }));
    await waitFor(() => expect(card.getAllByRole('link')).toHaveLength(4));
    await user.click(card.getByRole('button', { name: 'Página 3' }));

    expect(await card.findByRole('link', { name: /^Exame 8/ })).toBeVisible();
    await waitFor(() => expect(card.getAllByRole('link')).toHaveLength(1));
  });

  it('shows the empty state when nothing is pending', async () => {
    serve(plan({ examRequests: [], followUps: [] }));
    renderApp('/paciente');

    expect(await screen.findByRole('heading', { name: 'Resultados recentes' })).toBeVisible();
    const card = within(screen.getByRole('region', { name: 'Cuidados pendentes' }));
    expect(await card.findByText('Nenhum cuidado pendente')).toBeVisible();
    expect(card.queryByRole('link')).not.toBeInTheDocument();
  });

  it('marks a follow-up whose due date has passed', async () => {
    serve(plan({ examRequests: [], followUps: [{ ...plan().followUps[0]!, dueOn: '2020-01-10' }] }));
    renderApp('/paciente');

    const card = within(await screen.findByRole('region', { name: 'Cuidados pendentes' }));
    expect(await card.findByRole('link', { name: /Prazo venceu em 10\/01\/2020/ })).toBeVisible();
  });
});
