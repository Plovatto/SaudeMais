import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp, type ApiCall } from '@/test/render-app';
import {
  actions,
  appointment,
  openComplete,
  PAST,
  serve,
  unrecorded,
  type User,
} from '@/test/doctor-fixtures';
import { queryKeys } from '@lib/query-keys';
import type { VisitRecord } from './doctor-api';

const AWAITING_URL = '/medico/agenda?aba=consultas&situacao=aguardando-registro';
const HISTORY_URL = '/medico/agenda?aba=consultas&situacao=historico';

const examTypes = [
  {
    id: 'e1',
    code: 'hemograma',
    name: 'Hemograma',
    kind: 'lab',
    durationMin: 10,
    preparationNotes: null,
    isActive: true,
  },
  {
    id: 'e2',
    code: 'glicemia',
    name: 'Glicemia',
    kind: 'lab',
    durationMin: 10,
    preparationNotes: null,
    isActive: true,
  },
];

const record = (overrides: Partial<VisitRecord> = {}): VisitRecord => ({
  note: {
    chiefComplaint: 'Dor de cabeça',
    findings: null,
    plan: 'Pedir hemograma',
    patientInstructions: 'Beber água',
    createdAt: PAST,
    updatedAt: PAST,
  },
  examRequests: [
    { id: 'r1', examType: { id: 'e1', name: 'Hemograma' }, note: 'Em jejum', status: 'scheduled' },
  ],
  followUp: {
    dueOn: '2030-02-10',
    specialty: { id: 's1', name: 'Cardiologia' },
    note: null,
    status: 'requested',
  },
  editableUntil: '2099-01-01T12:00:00.000Z',
  canEdit: true,
  ...overrides,
});

const openDetail = async (user: User) => {
  await user.click(await screen.findByRole('button', { name: /^Andreia Soares/ }));
  return within(screen.getByRole('dialog', { name: 'Detalhes da consulta' }));
};

const completeCall = (calls: ApiCall[]) =>
  calls.find((call) => call.method === 'POST' && call.url.pathname === '/api/appointments/a1/complete');

describe('visit record', { timeout: 20_000 }, () => {
  it('walks through the record steps and saves everything with the completion', async () => {
    const { calls } = serve({
      lists: { awaiting: [unrecorded('a1')] },
      action: () => ({ status: 200, body: {} }),
    });
    const { user, queryClient } = renderApp(AWAITING_URL);
    queryClient.setQueryData(queryKeys.catalog.activeExamTypes, examTypes);
    const dialog = await openComplete(user, await openDetail(user));
    const steps = dialog.getByRole('navigation', { name: 'Etapas do registro' });
    expect(within(steps).getByRole('button', { name: 'Medidas' })).toHaveAttribute('aria-current', 'step');

    await user.click(dialog.getByRole('button', { name: 'Próximo' }));
    const complaint = await dialog.findByRole('textbox', { name: 'Queixa principal' });
    await waitFor(() => expect(complaint).toHaveFocus());
    expect(dialog.getByText('Queixa, achados e conduta ficam só para médicos.')).toBeVisible();
    await user.type(complaint, 'Dor de cabeça');
    await user.type(dialog.getByRole('textbox', { name: /^Orientações ao paciente/ }), 'Beber água');

    await user.click(dialog.getByRole('button', { name: 'Próximo' }));
    await user.click(await dialog.findByRole('checkbox', { name: 'Hemograma' }));
    await user.type(await dialog.findByRole('textbox', { name: 'Observação para Hemograma' }), 'Em jejum');
    expect(dialog.getByText('1 exame pedido.')).toBeVisible();

    await user.click(dialog.getByRole('button', { name: 'Próximo' }));
    await user.click(await dialog.findByRole('radio', { name: '30 dias' }));
    expect(dialog.queryByRole('button', { name: 'Próximo' })).not.toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Concluir consulta' }));

    expect(await screen.findByText('Consulta concluída.')).toBeVisible();
    expect(completeCall(calls)?.body).toEqual({
      startsAt: PAST,
      record: {
        note: { chiefComplaint: 'Dor de cabeça', patientInstructions: 'Beber água' },
        examRequests: [{ examTypeId: 'e1', note: 'Em jejum' }],
        followUp: { inDays: 30 },
      },
    });
  });

  it('jumps to the step with an invalid field when completing', async () => {
    const { calls } = serve({
      lists: { awaiting: [unrecorded('a1')] },
      action: () => ({ status: 200, body: {} }),
    });
    const { user } = renderApp(AWAITING_URL);
    const dialog = await openComplete(user, await openDetail(user));

    await user.click(dialog.getByRole('button', { name: 'Retorno' }));
    await user.click(await dialog.findByRole('radio', { name: 'Outro prazo' }));
    await user.type(await dialog.findByRole('textbox', { name: /^Prazo em dias/ }), '3');
    await user.click(dialog.getByRole('button', { name: 'Medidas' }));
    await user.click(dialog.getByRole('button', { name: 'Concluir consulta' }));

    const days = await dialog.findByRole('textbox', { name: /^Prazo em dias/ });
    await waitFor(() => expect(days).toHaveFocus());
    expect(days).toHaveAccessibleDescription(expect.stringContaining('O retorno é de 7 a 365 dias.'));
    expect(completeCall(calls)).toBeUndefined();
  });

  it('shows the record of a completed appointment and edits the note within the window', async () => {
    const { calls } = serve({
      lists: { history: [appointment('a1', { status: 'completed', startsAt: PAST, actions: actions() })] },
      routes: {
        '/api/appointments/a1/record': () => ({ status: 200, body: record() }),
        '/api/appointments/a1/record/note': () => ({
          status: 200,
          body: record({ note: { ...record().note!, findings: 'Pressão alta' } }),
        }),
      },
    });
    const { user } = renderApp(HISTORY_URL);
    const detail = await openDetail(user);
    const section = within(await detail.findByRole('region', { name: 'Registro do atendimento' }));

    expect(await section.findByText('Dor de cabeça')).toBeVisible();
    expect(section.getByText('Hemograma')).toBeVisible();
    expect(section.getByText('Agendado')).toBeVisible();
    expect(section.getByText(/^Até 10\/02\/2030 · Cardiologia$/)).toBeVisible();
    await user.click(section.getByRole('button', { name: 'Editar evolução' }));
    const edit = within(screen.getByRole('dialog', { name: 'Editar evolução' }));
    await user.type(edit.getByRole('textbox', { name: 'Achados do exame' }), 'Pressão alta');
    await user.click(edit.getByRole('button', { name: 'Salvar evolução' }));

    expect(await screen.findByText('Evolução salva.')).toBeVisible();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      chiefComplaint: 'Dor de cabeça',
      findings: 'Pressão alta',
      plan: 'Pedir hemograma',
      patientInstructions: 'Beber água',
    });
    expect(await section.findByText('Pressão alta')).toBeVisible();
  });

  it('shows the record read-only after the window', async () => {
    serve({
      lists: { history: [appointment('a1', { status: 'completed', startsAt: PAST, actions: actions() })] },
      routes: {
        '/api/appointments/a1/record': () => ({ status: 200, body: record({ canEdit: false }) }),
      },
    });
    const { user } = renderApp(HISTORY_URL);
    const detail = await openDetail(user);
    const section = within(await detail.findByRole('region', { name: 'Registro do atendimento' }));

    expect(await section.findByText('Somente leitura')).toBeVisible();
    expect(section.queryByRole('button', { name: 'Editar evolução' })).not.toBeInTheDocument();
  });
});
