import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  clinicalSummary,
  emptySummary,
  icdCode,
  medication,
  reportedAllergy,
} from '@/test/clinical-fixtures';
import { CHART_PATIENT, chartRoutes, clinicalSummaryPath } from '@/test/patient-chart-fixtures';
import { renderApp, serveApi, type ApiRoute } from '@/test/render-app';

const PAGE = `/medico/pacientes/${CHART_PATIENT}`;
const BASE = `/api/doctor/patients/${CHART_PATIENT}`;

const serve = (clinical?: ApiRoute, extra: Record<string, ApiRoute> = {}) =>
  serveApi(['doctor'], { ...chartRoutes(clinical ? { clinical } : {}), ...extra });

const card = (name: string) => screen.findByRole('region', { name });

async function openAllergies(user: ReturnType<typeof renderApp>['user']) {
  await user.click(await screen.findByRole('button', { name: 'Gerenciar alergias' }));
  return within(await screen.findByRole('dialog', { name: 'Alergias do paciente' })).findByRole('region', {
    name: 'Alergias',
  });
}

describe('clinical summary', { timeout: 20_000 }, () => {
  it('opens on the summary tab with the allergy banner highlighting severe allergies', async () => {
    serve();
    renderApp(PAGE);

    const banner = await screen.findByRole('region', { name: 'Alergias do paciente' });
    expect(await within(banner).findByText('Dipirona · grave')).toBeVisible();
    expect(within(banner).getByText(/Camarão/)).toHaveTextContent('Camarão · moderada (Relato do paciente)');
    expect(screen.getByRole('tab', { name: 'Resumo' })).toHaveAttribute('aria-selected', 'true');
    expect(await card('Problemas ativos')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Alergias' })).not.toBeInTheDocument();
  });

  it('keeps the banner when the allergies fail to load and retries', async () => {
    let fail = true;
    serve(() =>
      fail
        ? { status: 500, body: { code: 'INTERNAL_ERROR', message: 'x' } }
        : { status: 200, body: emptySummary() },
    );
    const { user } = renderApp(PAGE);

    const banner = await screen.findByRole('region', { name: 'Alergias do paciente' });
    expect(await within(banner).findByText('Não foi possível carregar as alergias.')).toBeVisible();
    fail = false;
    await user.click(within(banner).getByRole('button', { name: 'Tentar de novo' }));
    expect(await within(banner).findByText('Alergias não informadas')).toBeVisible();
  });

  it('shows the not informed and the denied allergy states', async () => {
    serve(() => ({ status: 200, body: emptySummary() }));
    const { user } = renderApp(PAGE);

    const banner = await screen.findByRole('region', { name: 'Alergias do paciente' });
    expect(await within(banner).findByText('Alergias não informadas')).toBeVisible();
    expect(
      within(await openAllergies(user)).getByText('Ninguém informou ainda se o paciente tem alergias.'),
    ).toBeVisible();
  });

  it('separates hypotheses and lists medications, open orders and the last visit', async () => {
    serve();
    const { user } = renderApp(PAGE);

    const problems = await card('Problemas ativos');
    expect(within(problems).getByText('1 confirmados · 1 em hipótese')).toBeVisible();
    expect(within(problems).getByText('Hipótese')).toBeVisible();
    expect(within(problems).getByText('CID I10 · Desde 10/03/2025')).toBeVisible();
    expect(within(await card('Medicamentos em uso')).getByText('Losartana · 50 mg')).toBeVisible();
    const pending = await card('Pedidos em aberto');
    expect(within(pending).getByText(/pedidos? de exame ou retorno$/)).toBeVisible();
    expect(within(pending).getByText('Atrasado')).toBeVisible();
    expect(within(pending).getByText('Não agendado')).toBeVisible();
    const visit = await card('Última consulta');
    expect(within(visit).getByText('Com Dr. Carlos Mendes')).toBeVisible();
    await user.click(within(visit).getByRole('button', { name: 'Ver evolução' }));
    expect(await within(visit).findByText('Dor no peito')).toBeVisible();
  });

  it('shows until when a prescribed medication is taken and when the treatment ended', async () => {
    serve(() => ({
      status: 200,
      body: clinicalSummary({
        medications: [
          medication({ id: 'm1', name: 'Cefalexina 500 mg', dose: null, endsOn: '2099-12-31' }),
          medication({ id: 'm2', name: 'Prednisona 20 mg', dose: null, endsOn: '2020-01-10' }),
        ],
      }),
    }));
    renderApp(PAGE);

    const medications = await card('Medicamentos em uso');
    expect(within(medications).getByText(/Tomar até 31\/12\/2099/)).toBeVisible();
    expect(within(medications).getByText(/Tratamento terminou em 10\/01\/2020/)).toBeVisible();
  });

  it('previews five open orders and keeps the others on the next page', async () => {
    const summary = clinicalSummary();
    const order = summary.pending.examRequests[0]!;
    serve(() => ({
      status: 200,
      body: {
        ...summary,
        pending: {
          followUps: [],
          examRequests: Array.from({ length: 7 }, (_, index) => ({
            ...order,
            id: `er${index}`,
            examType: { ...order.examType, name: `Exame ${index}` },
          })),
        },
      },
    }));
    const { user } = renderApp(PAGE);

    const pending = await card('Pedidos em aberto');
    expect(within(pending).getByText('Exame 4')).toBeVisible();
    expect(within(pending).queryByText('Exame 5')).not.toBeInTheDocument();
    await user.click(within(pending).getByRole('button', { name: 'Página 2' }));

    expect(await within(pending).findByText('Exame 6')).toBeVisible();
  });

  it('explains a note the doctor cannot read', async () => {
    const summary = clinicalSummary();
    serve(() => ({
      status: 200,
      body: {
        ...summary,
        lastVisit: summary.lastVisit && { ...summary.lastVisit, note: null, noteHidden: true },
      },
    }));
    renderApp(PAGE);

    expect(
      await within(await card('Última consulta')).findByText(/só aparece para quem atendeu o paciente/),
    ).toBeVisible();
  });

  it('confirms a report of the patient', async () => {
    const { calls } = serve(undefined, {
      [`${BASE}/allergies/al2/confirm`]: () => ({ status: 200, body: reportedAllergy() }),
    });
    const { user } = renderApp(PAGE);

    const allergies = await openAllergies(user);
    expect(within(allergies).getByText('Relato do paciente')).toBeVisible();
    await user.click(within(allergies).getByRole('button', { name: 'Ações de Camarão' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Confirmar relato' }));

    await waitFor(() =>
      expect(calls.some((call) => call.url.pathname.endsWith('/allergies/al2/confirm'))).toBe(true),
    );
    expect(await screen.findByText('Alergia confirmada.')).toBeVisible();
  });

  it('adds a problem choosing the ICD-10 code with the keyboard', async () => {
    const { calls } = serve(undefined, {
      '/api/icd-codes': () => ({
        status: 200,
        body: {
          items: [icdCode('J45', 'Asma'), icdCode('J45.0', 'Asma predominantemente alérgica')],
          page: 1,
          pageSize: 8,
          total: 2,
        },
      }),
      [`${BASE}/problems`]: () => ({ status: 201, body: {} }),
    });
    const { user } = renderApp(PAGE);

    await user.click(within(await card('Problemas ativos')).getByRole('button', { name: 'Novo problema' }));
    const search = await screen.findByRole('combobox', { name: 'Diagnóstico (CID-10)' });
    await user.type(search, 'asma');
    expect(await screen.findByRole('option', { name: /J45\.0/ })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeVisible();
    await user.type(search, 'asma');
    expect(await screen.findByRole('option', { name: /J45\.0/ })).toBeVisible();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByText('Asma predominantemente alérgica')).toBeVisible();
    await user.click(screen.getByRole('radio', { name: 'Hipótese' }));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        icdCodeId: 'icd-J45.0',
        verification: 'hypothesis',
      }),
    );
    expect(await screen.findByText('Problema registrado.')).toBeVisible();
  });

  it('requires a code before saving a problem', async () => {
    serve();
    const { user } = renderApp(PAGE);

    await user.click(within(await card('Problemas ativos')).getByRole('button', { name: 'Novo problema' }));
    await user.click(await screen.findByRole('button', { name: 'Salvar' }));

    const search = await screen.findByRole('combobox', { name: 'Diagnóstico (CID-10)' });
    expect(search).toHaveAccessibleDescription(expect.stringContaining('Escolha um código CID-10 da lista.'));
    expect(search).toHaveFocus();
  });

  it('removes a medication after the confirmation', async () => {
    const { calls } = serve(undefined, {
      [`${BASE}/medications/m1`]: () => ({ status: 204, body: undefined }),
    });
    const { user } = renderApp(PAGE);

    await user.click(
      within(await card('Medicamentos em uso')).getByRole('button', { name: 'Ações de Losartana' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Remover' }));
    const dialog = await screen.findByRole('dialog', { name: 'Remover Losartana?' });
    await user.click(within(dialog).getByRole('button', { name: 'Remover' }));

    await waitFor(() => expect(calls.some((call) => call.method === 'DELETE')).toBe(true));
    expect(await screen.findByText('Medicamento removido.')).toBeVisible();
  });

  it('marks that the patient denies allergies', async () => {
    const { calls } = serve(() => ({ status: 200, body: emptySummary() }), {
      [`${BASE}/allergy-status`]: () => ({ status: 200, body: { state: 'no_known_allergies' } }),
    });
    const { user } = renderApp(PAGE);

    await user.click(
      within(await openAllergies(user)).getByRole('button', { name: 'Paciente nega alergias' }),
    );

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PUT')?.body).toEqual({ status: 'no_known_allergies' }),
    );
  });

  it('keeps the encounters in the atendimentos segment', async () => {
    serve();
    const { user, router } = renderApp(PAGE);

    await user.click(await screen.findByRole('tab', { name: 'Atendimentos' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${PAGE}/atendimentos`));
    expect(await screen.findByRole('region', { name: 'Atendimentos do paciente' })).toBeVisible();
    expect(clinicalSummaryPath()).toBe(`${BASE}/clinical-summary`);
  });
});
