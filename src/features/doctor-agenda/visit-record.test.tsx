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
import { clinicalSummary, icdCode } from '@/test/clinical-fixtures';
import { queryKeys } from '@lib/query-keys';
import type { VisitRecord } from './doctor-api';

const diabetes = icdCode('E11.9', 'Diabetes mellitus não-insulino-dependente - sem complicações');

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
    assessment: null,
    plan: 'Pedir hemograma',
    patientInstructions: 'Beber água',
    diagnoses: [],
    version: 1,
    edited: false,
    createdAt: PAST,
    updatedAt: PAST,
  },
  addenda: [],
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
  canAddend: false,
  ...overrides,
});

const openDetail = async (user: User) => {
  await user.click(await screen.findByRole('button', { name: /^Andreia Soares/ }));
  return within(screen.getByRole('dialog', { name: 'Detalhes da consulta' }));
};

const openRecord = async (user: User, detail: Awaited<ReturnType<typeof openDetail>>) => {
  await user.click(detail.getByRole('tab', { name: 'Registro' }));
  return within(await detail.findByRole('region', { name: 'Registro do atendimento' }));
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
    const steps = dialog.getByRole('tablist', { name: 'Etapas do registro' });
    expect(within(steps).getByRole('tab', { name: 'Medidas' })).toHaveAttribute('aria-selected', 'true');

    await user.click(dialog.getByRole('button', { name: 'Próximo' }));
    const complaint = await dialog.findByRole('textbox', { name: 'Queixa principal' });
    await waitFor(() => expect(complaint).toHaveFocus());
    expect(dialog.getByText('Queixa, achados, avaliação e conduta ficam só para médicos.')).toBeVisible();
    await user.type(dialog.getByRole('textbox', { name: 'Avaliação' }), 'Cefaleia tensional');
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
        note: {
          chiefComplaint: 'Dor de cabeça',
          assessment: 'Cefaleia tensional',
          patientInstructions: 'Beber água',
        },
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

    await user.click(dialog.getByRole('tab', { name: 'Retorno' }));
    await user.click(await dialog.findByRole('radio', { name: 'Outro prazo' }));
    await user.type(await dialog.findByRole('textbox', { name: /^Prazo em dias/ }), '3');
    await user.click(dialog.getByRole('tab', { name: 'Medidas' }));
    await user.click(dialog.getByRole('button', { name: 'Concluir consulta' }));

    const days = await dialog.findByRole('textbox', { name: /^Prazo em dias/ });
    await waitFor(() => expect(days).toHaveFocus());
    expect(days).toHaveAccessibleDescription(expect.stringContaining('O retorno é de 7 a 365 dias.'));
    expect(completeCall(calls)).toBeUndefined();
  });

  it('records ICD-10 codes with the assessment, each with its verification and problem list choice', async () => {
    const { calls } = serve({
      lists: { awaiting: [unrecorded('a1')] },
      action: () => ({ status: 200, body: {} }),
      routes: {
        '/api/icd-codes': () => ({
          status: 200,
          body: { items: [icdCode(), diabetes], page: 1, pageSize: 8, total: 2 },
        }),
      },
    });
    const { user } = renderApp(AWAITING_URL);
    const dialog = await openComplete(user, await openDetail(user));
    await user.click(dialog.getByRole('tab', { name: 'Evolução' }));

    const search = await dialog.findByRole('combobox', { name: 'Diagnóstico (CID-10)' });
    await user.type(search, 'hiper');
    await user.click(await dialog.findByRole('option', { name: /^I10/ }));
    await user.type(search, 'diab');
    await user.click(await dialog.findByRole('option', { name: /^E11\.9/ }));
    const codes = within(dialog.getByRole('list', { name: 'Códigos CID-10 da avaliação' }));
    const [, second] = codes.getAllByRole('listitem');
    await user.click(within(second!).getByRole('radio', { name: 'Hipótese' }));
    await user.click(within(second!).getByRole('checkbox', { name: 'Adicionar à lista de problemas' }));

    await user.click(dialog.getByRole('button', { name: 'Concluir consulta' }));
    const assessment = await dialog.findByRole('textbox', { name: 'Avaliação' });
    await waitFor(() => expect(assessment).toHaveFocus());
    expect(assessment).toHaveAccessibleDescription(
      expect.stringContaining('Escreva a avaliação para gravar os códigos CID-10.'),
    );
    expect(completeCall(calls)).toBeUndefined();

    await user.type(assessment, 'Hipertensão sem controle');
    await user.click(dialog.getByRole('button', { name: 'Concluir consulta' }));
    expect(await screen.findByText('Consulta concluída.')).toBeVisible();
    expect(completeCall(calls)?.body).toEqual({
      startsAt: PAST,
      record: {
        note: {
          assessment: 'Hipertensão sem controle',
          diagnoses: [
            { icdCodeId: 'icd-I10', verification: 'confirmed', addToProblems: true },
            { icdCodeId: 'icd-E11.9', verification: 'hypothesis', addToProblems: false },
          ],
        },
      },
    });
  });

  it('shows the codes of the note and sends them only when changed in the edit', async () => {
    const coded = record({
      note: { ...record().note!, diagnoses: [{ icd: icdCode(), verification: 'confirmed' }] },
    });
    const { calls } = serve({
      lists: { history: [appointment('a1', { status: 'completed', startsAt: PAST, actions: actions() })] },
      routes: {
        '/api/appointments/a1/record': () => ({ status: 200, body: coded }),
        '/api/appointments/a1/record/note': () => ({ status: 200, body: coded }),
      },
    });
    const { user } = renderApp(HISTORY_URL);
    const detail = await openDetail(user);
    const section = await openRecord(user, detail);

    expect(await section.findByText('Hipertensão essencial (primária)')).toBeVisible();
    await user.click(section.getByRole('button', { name: 'Editar evolução' }));
    const edit = within(screen.getByRole('dialog', { name: 'Editar evolução' }));
    expect(edit.queryByRole('checkbox', { name: 'Adicionar à lista de problemas' })).not.toBeInTheDocument();
    await user.click(edit.getByRole('radio', { name: 'Hipótese' }));
    await user.click(edit.getByRole('button', { name: 'Salvar evolução' }));

    expect(await screen.findByText('Evolução salva.')).toBeVisible();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      diagnoses: [{ icdCodeId: 'icd-I10', verification: 'hypothesis', addToProblems: false }],
    });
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
    const section = await openRecord(user, detail);

    expect(await section.findByText('Dor de cabeça')).toBeVisible();
    expect(section.getByText('Hemograma')).toBeVisible();
    expect(section.getByText('Agendado')).toBeVisible();
    expect(section.getByText(/^Até 10\/02\/2030 · Cardiologia$/)).toBeVisible();
    await user.click(section.getByRole('button', { name: 'Editar evolução' }));
    const edit = within(screen.getByRole('dialog', { name: 'Editar evolução' }));
    await user.type(edit.getByRole('textbox', { name: 'Achados do exame' }), 'Pressão alta');
    await user.click(edit.getByRole('button', { name: 'Salvar evolução' }));

    expect(await screen.findByText('Evolução salva.')).toBeVisible();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ findings: 'Pressão alta' });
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
    const section = await openRecord(user, detail);

    expect(await section.findByText('Somente leitura')).toBeVisible();
    expect(section.queryByRole('button', { name: 'Editar evolução' })).not.toBeInTheDocument();
  });
  it('flags an edited note, lists its versions and adds an addendum after the window', async () => {
    const addendum = {
      id: 'ad1',
      author: { id: 'd1', fullName: 'Dra. Helena Prado' },
      text: 'Hemograma sem alterações.',
      createdAt: PAST,
    };
    const edited = record({
      note: { ...record().note!, assessment: 'Cefaleia tensional', version: 2, edited: true },
      canEdit: false,
      canAddend: true,
    });
    const { calls } = serve({
      lists: { history: [appointment('a1', { status: 'completed', startsAt: PAST, actions: actions() })] },
      routes: {
        '/api/appointments/a1/record': () => ({ status: 200, body: edited }),
        '/api/appointments/a1/record/history': () => ({
          status: 200,
          body: {
            versions: [
              { ...edited.note!, version: 2, author: addendum.author, createdAt: PAST },
              { ...edited.note!, assessment: null, version: 1, author: addendum.author, createdAt: PAST },
            ],
            addenda: [],
          },
        }),
        '/api/appointments/a1/record/addenda': () => ({
          status: 201,
          body: { ...edited, addenda: [addendum], canAddend: true },
        }),
      },
    });
    const { user } = renderApp(HISTORY_URL);
    const detail = await openDetail(user);
    const section = await openRecord(user, detail);

    expect(await section.findByText('Editada')).toBeVisible();
    expect(section.getByText('Cefaleia tensional')).toBeVisible();
    expect(section.queryByRole('button', { name: 'Editar evolução' })).not.toBeInTheDocument();

    await user.click(section.getByRole('button', { name: 'Histórico' }));
    const history = within(await screen.findByRole('dialog', { name: 'Histórico da evolução' }));
    expect(await history.findByText('Versão 2')).toBeVisible();
    expect(history.getByText('Versão 1')).toBeInTheDocument();
    expect(history.getByText('Atual')).toBeVisible();
    expect(history.getByText('Nenhum adendo.')).toBeVisible();
    await user.keyboard('{Escape}');

    await user.click(section.getByRole('button', { name: 'Adicionar adendo' }));
    const form = within(await screen.findByRole('dialog', { name: 'Adicionar adendo' }));
    await user.click(form.getByRole('button', { name: 'Salvar adendo' }));
    expect(await form.findByText('Escreva o adendo.')).toBeVisible();
    await user.type(form.getByRole('textbox', { name: 'Adendo' }), 'Hemograma sem alterações.');
    await user.click(form.getByRole('button', { name: 'Salvar adendo' }));

    expect(await screen.findByText('Adendo salvo.')).toBeVisible();
    expect(calls.find((call) => call.url.pathname.endsWith('/addenda'))?.body).toEqual({
      text: 'Hemograma sem alterações.',
    });
    expect(await section.findByText('Hemograma sem alterações.')).toBeVisible();
    expect(section.getByText(/^Dra\. Helena Prado · /)).toBeVisible();
  });

  it('opens the patient summary in place of the record form on small screens', async () => {
    serve({
      lists: { awaiting: [unrecorded('a1')] },
      routes: {
        '/api/doctor/patients/p-a1/clinical-summary': () => ({ status: 200, body: clinicalSummary() }),
      },
    });
    const { user } = renderApp(AWAITING_URL);
    const dialog = await openComplete(user, await openDetail(user));

    await user.click(dialog.getByRole('button', { name: 'Mostrar o resumo do paciente' }));
    expect(dialog.getByRole('button', { name: 'Ocultar o resumo do paciente' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(await dialog.findByText('Dipirona')).toBeVisible();
    expect(dialog.getByText('Hipertensão essencial (primária)')).toBeVisible();
    expect(dialog.getByText('Losartana', { exact: false })).toBeVisible();
    expect(dialog.getByText('Dor no peito')).toBeVisible();
  });
});
