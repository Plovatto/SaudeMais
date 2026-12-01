import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { allergy, patientHealth, reportedAllergy } from '@/test/clinical-fixtures';
import { renderApp, serveApi, type ApiRoute } from '@/test/render-app';

const PAGE = '/paciente/saude';
const BASE = '/api/patient/health';

const serve = (
  health: ApiRoute = () => ({ status: 200, body: patientHealth() }),
  extra: Record<string, ApiRoute> = {},
) => serveApi(['patient'], { [BASE]: health, ...extra });

const card = (name: string) => screen.findByRole('region', { name });

describe('my health', { timeout: 20_000 }, () => {
  it('lists allergies, medications and confirmed problems with the report marks', async () => {
    serve();
    renderApp(PAGE);

    expect(await screen.findByRole('heading', { level: 1, name: 'Minha saúde' })).toBeVisible();
    const allergies = await card('Alergias');
    expect(within(allergies).getByText('Dipirona')).toBeVisible();
    expect(within(allergies).getAllByText('Relato do paciente')).toHaveLength(1);
    expect(within(allergies).queryByRole('button', { name: 'Ações de Dipirona' })).not.toBeInTheDocument();
    expect(within(allergies).getByRole('button', { name: 'Ações de Camarão' })).toBeVisible();
    expect(within(await card('Medicamentos em uso')).getByText('Sem posologia informada')).toBeVisible();
    expect(
      within(await card('Problemas de saúde')).getByText('Hipertensão essencial (primária)'),
    ).toBeVisible();
  });

  it('reports an allergy', async () => {
    const { calls } = serve(undefined, {
      [`${BASE}/allergies`]: () => ({ status: 201, body: reportedAllergy() }),
    });
    const { user } = renderApp(PAGE);

    await user.click(within(await card('Alergias')).getByRole('button', { name: 'Informar alergia' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Informar alergia' }));
    await user.type(panel.getByRole('textbox', { name: /Substância ou alimento/ }), ' Látex ');
    await user.click(panel.getByRole('button', { name: /^Tipo/ }));
    await user.click(screen.getByRole('option', { name: 'Ambiente' }));
    await user.click(panel.getByRole('button', { name: /^Gravidade/ }));
    await user.click(screen.getByRole('option', { name: 'Grave' }));
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        substance: 'Látex',
        category: 'environment',
        severity: 'severe',
      }),
    );
    expect(await screen.findByText('Alergia registrada.')).toBeVisible();
  });

  it('validates the allergy form', async () => {
    serve();
    const { user } = renderApp(PAGE);

    await user.click(within(await card('Alergias')).getByRole('button', { name: 'Informar alergia' }));
    await user.click(await screen.findByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Informe a substância, com até 120 caracteres.')).toBeVisible();
  });

  it('says there are no allergies and can undo it', async () => {
    let state = 'unknown';
    const { calls } = serve(
      () => ({ status: 200, body: patientHealth({ allergies: { state: state as 'unknown', items: [] } }) }),
      {
        [`${BASE}/allergy-status`]: (_method, body) => {
          state = (body as { status: string }).status;
          return { status: 200, body: { state } };
        },
      },
    );
    const { user } = renderApp(PAGE);

    await user.click(within(await card('Alergias')).getByRole('button', { name: 'Não tenho alergias' }));

    expect(await screen.findByText('Você informou que não tem alergias.')).toBeVisible();
    expect(calls.find((call) => call.method === 'PUT')?.body).toEqual({ status: 'no_known_allergies' });
    await user.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(await screen.findByText('Conte para seus médicos se você tem alguma alergia.')).toBeVisible();
  });

  it('stops a reported medication from the edit panel', async () => {
    const { calls } = serve(undefined, { [`${BASE}/medications/m2`]: () => ({ status: 200, body: {} }) });
    const { user } = renderApp(PAGE);

    await user.click(
      within(await card('Medicamentos em uso')).getByRole('button', { name: 'Ações de Vitamina D' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Editar' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar medicamento' }));
    await user.click(panel.getByRole('switch', { name: 'Parou de usar' }));
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
        name: 'Vitamina D',
        dose: '',
        instructions: '',
        startedOn: null,
        status: 'stopped',
      }),
    );
  });

  it('shows the server message when a confirmed entry can no longer change', async () => {
    serve(
      () => ({
        status: 200,
        body: patientHealth({ allergies: { state: 'has_allergies', items: [allergy(), reportedAllergy()] } }),
      }),
      {
        [`${BASE}/allergies/al2`]: () => ({
          status: 409,
          body: { code: 'ENTRY_CONFIRMED', message: 'Este registro já foi confirmado por um médico.' },
        }),
      },
    );
    const { user } = renderApp(PAGE);

    await user.click(within(await card('Alergias')).getByRole('button', { name: 'Ações de Camarão' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Editar' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Editar alergia' }));
    await user.type(panel.getByRole('textbox', { name: /Reação/ }), 'Coceira');
    await user.click(panel.getByRole('button', { name: 'Salvar' }));

    expect(await panel.findByText('Este registro já foi confirmado por um médico.')).toBeVisible();
  });

  it('shows the error state with a retry', async () => {
    serve(() => ({ status: 500, body: { code: 'INTERNAL_ERROR', message: 'x' } }));
    renderApp(PAGE);

    expect(await screen.findByRole('button', { name: /Tentar de novo/ })).toBeVisible();
  });
});
