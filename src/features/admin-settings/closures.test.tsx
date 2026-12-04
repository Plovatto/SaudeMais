import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@lib/query-keys';
import { renderApp } from '@/test/render-app';
import { page, serveSettings as serve } from '@/test/settings-fixtures';

const PATH = '/admin/configuracoes/fechamentos';
const API = '/api/admin/unit-closures';
const UNIT = { id: '0190a5d2-6b7e-7c3a-9f1e-2d4c6b8a0e13', name: 'Unidade Central' };

const closure = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  unit: null,
  startsOn: '2026-12-24',
  endsOn: '2026-12-26',
  kind: 'maintenance',
  reason: `Fechamento ${id}`,
  createdAt: '2026-11-14T12:00:00.000Z',
  deletable: true,
  ...overrides,
});

const affected = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  kind: 'appointment',
  startsAt: '2026-12-24T13:00:00.000Z',
  patientName: `Paciente ${id}`,
  unit: UNIT,
  doctorName: 'Dra. Ana Lima',
  examName: null,
  ...overrides,
});

const watchInvalidations = (queryClient: ReturnType<typeof renderApp>['queryClient']) => {
  const spy = vi.spyOn(queryClient, 'invalidateQueries');
  return () => spy.mock.calls.map(([filters]) => filters?.queryKey);
};

const ADMIN_KEYS = [
  queryKeys.adminHome,
  queryKeys.adminReports,
  queryKeys.adminInsightsAll,
  queryKeys.adminOperationsAll,
];

const units = { '/api/units': () => ({ status: 200, body: [{ ...UNIT, isActive: true }] }) };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-20T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('admin closures', { timeout: 15_000 }, () => {
  it('lists closures with kind, locations and period and deletes a future one', async () => {
    const { calls } = serve({
      [API]: () => ({
        status: 200,
        body: page([
          closure('A', { startsOn: '2026-11-20', endsOn: '2026-11-21', deletable: false, kind: 'holiday' }),
          closure('B', { unit: UNIT }),
        ]),
      }),
      [`${API}/B`]: () => ({ status: 204 }),
    });
    const { user } = renderApp(PATH);

    const ongoing = (await screen.findByText('Fechamento A', {}, { timeout: 10_000 })).closest(
      'li',
    ) as HTMLElement;
    expect(within(ongoing).getByText('Em andamento')).toBeInTheDocument();
    expect(
      within(ongoing).getByText(/Feriado · Todas as unidades · 20\/11 a 21\/11\/2026/),
    ).toBeInTheDocument();
    expect(within(ongoing).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Fechamentos' })).toHaveAttribute('aria-selected', 'true');

    const future = screen.getByText('Fechamento B').closest('li') as HTMLElement;
    expect(
      within(future).getByText(/Manutenção · Unidade Central · 24\/12 a 26\/12\/2026/),
    ).toBeInTheDocument();
    await user.click(within(future).getByRole('button', { name: 'Apagar o fechamento Fechamento B' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Apagar o fechamento Fechamento B?' }));
    await user.click(dialog.getByRole('button', { name: 'Apagar fechamento' }));

    await waitFor(() =>
      expect(calls.some((call) => call.method === 'DELETE' && call.url.pathname === `${API}/B`)).toBe(true),
    );
    expect(await screen.findByText('Fechamento apagado. Os dias voltaram a ter vagas.')).toBeInTheDocument();
  });

  it('reviews the impact before closing chosen locations and cancels the affected bookings', async () => {
    const { calls } = serve({
      ...units,
      [API]: (method) =>
        method === 'POST'
          ? { status: 201, body: { items: [closure('N', { unit: UNIT })], cancelledBookings: 2 } }
          : { status: 200, body: page([]) },
      [`${API}/impact`]: () => ({
        status: 200,
        body: {
          ...page([affected('1'), affected('2', { kind: 'exam', doctorName: null, examName: 'Hemograma' })]),
          total: 12,
        },
      }),
    });
    const { user, queryClient } = renderApp(PATH);
    const invalidated = watchInvalidations(queryClient);
    await user.click(await screen.findByRole('button', { name: 'Novo fechamento' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo fechamento' }));

    await user.click(panel.getByRole('button', { name: 'Ver impacto' }));
    expect(await panel.findByText('Informe o motivo (até 200 caracteres).')).toBeInTheDocument();

    await user.click(panel.getByRole('radio', { name: 'Escolher unidades' }));
    await user.click(await panel.findByRole('checkbox', { name: 'Unidade Central' }));
    await user.clear(panel.getByLabelText('Primeiro dia'));
    await user.type(panel.getByLabelText('Primeiro dia'), '2026-12-24');
    await user.clear(panel.getByLabelText('Último dia'));
    await user.type(panel.getByLabelText('Último dia'), '2026-12-26');
    await user.click(panel.getByRole('radio', { name: 'Manutenção' }));
    await user.type(panel.getByLabelText('Motivo'), 'Reforma elétrica');
    await user.click(panel.getByRole('button', { name: 'Ver impacto' }));

    const list = within(await panel.findByRole('list', { name: 'Agendamentos afetados' }));
    expect(list.getByText('Paciente 1')).toBeInTheDocument();
    expect(list.getByText(/Consulta · Dra. Ana Lima/)).toBeInTheDocument();
    expect(list.getByText(/Exame · Hemograma/)).toBeInTheDocument();
    expect(panel.getByText('agendamentos ativos nesse período')).toBeInTheDocument();
    expect(panel.getByText('E mais 10 agendamentos.')).toBeInTheDocument();
    expect(calls.find((call) => call.url.pathname === `${API}/impact`)?.body).toEqual({
      unitIds: [UNIT.id],
      startsOn: '2026-12-24',
      endsOn: '2026-12-26',
      page: 1,
      pageSize: 10,
    });
    expect(
      panel.getByRole('checkbox', { name: 'Cancelar esses agendamentos e avisar pacientes e médicos' }),
    ).toBeChecked();

    await user.click(panel.getByRole('button', { name: 'Fechar unidades' }));

    expect(
      await screen.findByText(
        'Fechamento criado. 2 agendamentos foram cancelados e as pessoas foram avisadas.',
      ),
    ).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST' && call.url.pathname === API)?.body).toEqual({
      unitIds: [UNIT.id],
      startsOn: '2026-12-24',
      endsOn: '2026-12-26',
      kind: 'maintenance',
      reason: 'Reforma elétrica',
      cancelAffected: true,
    });
    ADMIN_KEYS.forEach((key) => expect(invalidated()).toContainEqual(key));
  });

  it('goes back to the draft keeping the values and can keep the bookings', async () => {
    const { calls } = serve({
      ...units,
      [API]: (method) =>
        method === 'POST'
          ? { status: 201, body: { items: [closure('N')], cancelledBookings: 0 } }
          : { status: 200, body: page([]) },
      [`${API}/impact`]: () => ({ status: 200, body: page([affected('1')]) }),
    });
    const { user, queryClient } = renderApp(PATH);
    const invalidated = watchInvalidations(queryClient);
    await user.click(await screen.findByRole('button', { name: 'Novo fechamento' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo fechamento' }));
    await user.type(panel.getByLabelText('Motivo'), 'Dedetização');
    await user.click(panel.getByRole('button', { name: 'Ver impacto' }));

    await user.click(await panel.findByRole('button', { name: 'Voltar' }));
    expect(await panel.findByLabelText('Motivo')).toHaveValue('Dedetização');
    await user.click(panel.getByRole('button', { name: 'Ver impacto' }));
    await user.click(
      await panel.findByRole('checkbox', {
        name: 'Cancelar esses agendamentos e avisar pacientes e médicos',
      }),
    );
    expect(await panel.findByText(/Sem cancelar, os agendamentos continuam marcados/)).toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Fechar unidades' }));

    expect(await screen.findByText('Fechamento criado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST' && call.url.pathname === API)?.body).toMatchObject({
      unitIds: null,
      cancelAffected: false,
    });
    expect(invalidated()).toContainEqual(queryKeys.catalog.closures);
    ADMIN_KEYS.forEach((key) => expect(invalidated()).not.toContainEqual(key));
  });

  it('shows the API field error of the draft next to the field', async () => {
    serve({
      [API]: () => ({ status: 200, body: page([]) }),
      [`${API}/impact`]: () => ({
        status: 422,
        body: {
          code: 'PAST_DATE',
          message: 'Escolha hoje ou uma data futura.',
          fields: { startsOn: 'Escolha hoje ou uma data futura.' },
        },
      }),
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: 'Novo fechamento' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Novo fechamento' }));
    await user.type(panel.getByLabelText('Motivo'), 'Reforma');
    await user.click(panel.getByRole('button', { name: 'Ver impacto' }));

    expect(await panel.findByText('Escolha hoje ou uma data futura.')).toBeInTheDocument();
    expect(panel.getByLabelText('Primeiro dia')).toHaveAttribute('aria-invalid', 'true');
  });

  it('imports the checked national holidays of the year', async () => {
    const holiday = (date: string, name: string, overrides: Record<string, unknown> = {}) => ({
      date,
      key: 'christmas',
      name,
      optional: false,
      registered: false,
      past: false,
      affectedBookings: 0,
      ...overrides,
    });
    const { calls } = serve({
      [API]: () => ({ status: 200, body: page([]) }),
      [`${API}/holidays`]: (method, _body, url) =>
        method === 'POST'
          ? { status: 201, body: { items: [], cancelledBookings: 3 } }
          : {
              status: 200,
              body: {
                year: Number(url.searchParams.get('year')),
                items: [
                  holiday('2026-11-15', 'Proclamação da República', { past: true }),
                  holiday('2026-11-20', 'Consciência Negra', { registered: true }),
                  holiday('2026-12-25', 'Natal', { affectedBookings: 3 }),
                  holiday('2027-02-08', 'Segunda-feira de Carnaval', { optional: true }),
                ],
              },
            },
    });
    const { user, queryClient } = renderApp(PATH);
    const invalidated = watchInvalidations(queryClient);
    await user.click(await screen.findByRole('button', { name: 'Importar feriados' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Importar feriados nacionais' }));

    const list = within(await panel.findByRole('list', { name: 'Feriados de 2026' }));
    expect(list.getByRole('checkbox', { name: /Proclamação da República/ })).toBeDisabled();
    expect(list.getByRole('checkbox', { name: /Consciência Negra/ })).toBeDisabled();
    expect(list.getByText('Já cadastrado')).toBeInTheDocument();
    expect(list.getByRole('checkbox', { name: /Natal/ })).toBeChecked();
    expect(list.getByText(/3 agendamentos ativos/)).toBeInTheDocument();
    expect(list.getByRole('checkbox', { name: /Carnaval/ })).not.toBeChecked();

    await user.click(list.getByRole('checkbox', { name: /Carnaval/ }));
    await user.click(panel.getByRole('button', { name: 'Importar 2 feriados' }));

    expect(
      await screen.findByText('Feriados importados. 3 agendamentos foram cancelados.'),
    ).toBeInTheDocument();
    expect(
      calls.find((call) => call.method === 'POST' && call.url.pathname === `${API}/holidays`)?.body,
    ).toEqual({
      dates: ['2026-12-25', '2027-02-08'],
      cancelAffected: true,
    });
    ADMIN_KEYS.forEach((key) => expect(invalidated()).toContainEqual(key));

    await user.click(screen.getByRole('button', { name: 'Importar feriados' }));
    const again = within(await screen.findByRole('dialog', { name: 'Importar feriados nacionais' }));
    await user.click(again.getByRole('radio', { name: '2027' }));
    expect(await again.findByRole('list', { name: 'Feriados de 2027' })).toBeInTheDocument();
  });
});
