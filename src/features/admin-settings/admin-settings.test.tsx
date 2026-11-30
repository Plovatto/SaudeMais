import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { holdRequests, openTab, renderApp } from '@/test/render-app';
import { DESKTOP_QUERY } from '@hooks/useMediaQuery';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { page, policy, serveSettings as serve, untranslated } from '@/test/settings-fixtures';

const specialty = (index: number, overrides: Record<string, unknown> = {}) => ({
  id: `spec-${index}`,
  name: `Especialidade ${index}`,
  council: 'CRM',
  appointmentDurationMin: 30,
  isActive: true,
  ...untranslated,
  ...overrides,
});

const unit = (overrides: Record<string, unknown> = {}) => ({
  id: 'u1',
  name: 'Central',
  address: 'Rua A, 1',
  phone: '+551133334444',
  isActive: true,
  hours: [],
  ...untranslated,
  ...overrides,
});

const examType = (id: string, name: string, isActive = true) => ({
  id,
  code: name.toLowerCase().replace(/\W/g, '_'),
  name,
  kind: 'imaging',
  durationMin: 15,
  preparationNotes: null,
  isActive,
  ...untranslated,
});

const row = (name: string, card?: string) =>
  within(card ? (document.getElementById(card) as HTMLElement) : document.body).getByRole('button', {
    name: new RegExp(`^${name}`),
  });

const serveOffer = (routes: Parameters<typeof serve>[0] = {}) =>
  serve({
    '/api/admin/units': () => ({ status: 200, body: page([unit()]) }),
    '/api/admin/exam-types': () => ({ status: 200, body: page([examType('e1', 'Raio-X')]) }),
    '/api/admin/units/u1/exam-offers': () => ({
      status: 200,
      body: [{ examTypeId: 'e1', examTypeName: 'Raio-X', capacityPerSlot: 2, isActive: true }],
    }),
    ...routes,
  });

const findForm = (name: string) => screen.findByRole('form', { name });

const requestUrls = (fetchMock: ReturnType<typeof serve>['fetchMock']) =>
  fetchMock.mock.calls.map(([url]) => String(url instanceof Request ? url.url : url));

describe('admin settings', () => {
  it('shows every section on one page with details, statuses and pages per card', async () => {
    const { fetchMock } = serve({
      '/api/admin/specialties': () => ({
        status: 200,
        body: page([specialty(1), specialty(2, { isActive: false, council: 'CRN' })], 45),
      }),
      '/api/admin/units': () => ({ status: 200, body: page([unit()]) }),
    });
    const { user, router } = renderApp('/admin/configuracoes');

    expect(await screen.findByText('Especialidade 1')).toBeInTheDocument();
    expect(screen.getByText('CRN · consultas de 30 min')).toBeInTheDocument();
    expect(within(row('Especialidade 2')).getByText('Inativa')).toBeInTheDocument();
    expect(await screen.findByText('Rua A, 1 · sem horário definido')).toBeInTheDocument();
    for (const title of ['Unidades', 'Exames por unidade', 'Integrações', 'Agendamento', 'Tipos de exame']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }

    await user.click(screen.getByRole('button', { name: 'Página 2' }));

    await waitFor(() => expect(requestUrls(fetchMock).some((url) => url.includes('page=2'))).toBe(true));
    expect(router.state.location.search).toBe('?pagina-especialidades=2');
  });

  it('reads the page of a card from the URL and moves back to the last page when it is past the end', async () => {
    const { fetchMock } = serve({
      '/api/admin/specialties': () => ({ status: 200, body: page([specialty(1)], 45) }),
    });
    const { router } = renderApp('/admin/configuracoes?pagina-especialidades=9');

    await waitFor(() => expect(router.state.location.search).toBe('?pagina-especialidades=3'));
    expect(requestUrls(fetchMock).some((url) => url.includes('page=9'))).toBe(true);
    await waitFor(() => expect(requestUrls(fetchMock).some((url) => url.includes('page=3'))).toBe(true));
  });

  it('splits the settings into tabs kept in the address', async () => {
    serve({});
    const { router, user } = renderApp('/admin/configuracoes');

    expect(await screen.findByRole('tab', { name: 'Agendamento' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Integrações' }));

    expect(router.state.location.pathname).toBe('/admin/configuracoes/integracoes');
    expect(screen.getByRole('tab', { name: 'Integrações' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Integrações' })).toBeInTheDocument();
    expect(document.getElementById('integracoes')).not.toHaveFocus();
  });

  it('switches the section from the picker used below the desktop width', async () => {
    serve({});
    const { router, user } = renderApp('/admin/configuracoes');

    await user.click(await screen.findByRole('button', { name: /^Seções das configurações Agendamento/ }));
    await user.click(screen.getByRole('option', { name: 'Comunicados' }));

    expect(router.state.location.pathname).toBe('/admin/configuracoes/comunicados');
    expect(screen.getByRole('tab', { name: 'Comunicados' })).toHaveAttribute('aria-selected', 'true');
  });

  it('focuses the card of a deep link and leaves unknown sections', async () => {
    serve({});
    const { router } = renderApp('/admin/configuracoes/exames');

    await waitFor(() => expect(document.getElementById('exames')).toHaveFocus());
    expect(screen.getByRole('tab', { name: 'Catálogo' })).toHaveAttribute('aria-selected', 'true');

    await router.navigate('/admin/configuracoes/desconhecida');
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/configuracoes'));
  });

  it('scrolls to a deep linked card again once the cards above it have loaded', async () => {
    const unitLoaded: boolean[] = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      if (this.id === 'exames')
        unitLoaded.push(screen.queryByText('Rua A, 1 · sem horário definido') !== null);
    });
    serve({ '/api/admin/units': () => ({ status: 200, body: page([unit()]) }) });
    renderApp('/admin/configuracoes/exames');

    await waitFor(() => expect(unitLoaded.at(-1)).toBe(true));
    expect(unitLoaded[0]).toBe(false);
  });

  it('shows an empty state for a list without items', async () => {
    serve({});
    renderApp('/admin/configuracoes');

    expect(await screen.findByText('Nenhum tipo de exame cadastrado.')).toBeInTheDocument();
    expect(screen.getByText('Escolha uma unidade para ver os exames que ela faz.')).toBeInTheDocument();
  });

  it('validates a new exam type and sends empty preparation notes as null', async () => {
    let attempts = 0;
    const { calls } = serve({
      '/api/admin/exam-types': (method, body) => {
        if (method !== 'POST') return { status: 200, body: page([]) };
        attempts += 1;
        return attempts === 1
          ? { status: 409, body: { message: 'Código em uso.', code: 'CODE_TAKEN' } }
          : { status: 201, body: { id: 'e1', isActive: true, ...(body as object) } };
      },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: 'Adicionar tipo de exame' }));
    const form = await findForm('Novo tipo de exame');
    const duration = within(form).getByLabelText('Duração (minutos)');

    await user.type(within(form).getByLabelText('Nome'), 'Hemograma');
    await user.type(within(form).getByLabelText('Código'), 'Hemo-grama');
    await user.clear(duration);
    await user.type(duration, '17');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText(/Use letras minúsculas, números e _/)).toBeInTheDocument();
    expect(within(form).getByText('Use múltiplos de 5 minutos.')).toBeInTheDocument();

    await user.clear(within(form).getByLabelText('Código'));
    await user.type(within(form).getByLabelText('Código'), 'hemograma');
    await user.clear(duration);
    await user.type(duration, '20');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText('Já existe um tipo de exame com esse código.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      code: 'hemograma',
      name: 'Hemograma',
      kind: 'lab',
      durationMin: 20,
      preparationNotes: null,
    });
  });

  it('validates a new specialty and shows conflicts from the API on the field', async () => {
    const { calls } = serve({
      '/api/admin/specialties': (method) =>
        method === 'POST'
          ? {
              status: 409,
              body: {
                message: 'Já existe.',
                code: 'NAME_TAKEN',
                fields: { name: 'Já existe uma especialidade com esse nome.' },
              },
            }
          : { status: 200, body: page([]) },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: 'Adicionar especialidade' }));
    const form = await findForm('Nova especialidade');

    expect(within(form).queryByRole('switch')).not.toBeInTheDocument();
    await user.type(within(form).getByLabelText('Nome'), 'Cardiologia');
    await user.clear(within(form).getByLabelText('Conselho profissional'));
    await user.type(within(form).getByLabelText('Conselho profissional'), 'cr');
    await user.clear(within(form).getByLabelText('Duração da consulta (minutos)'));
    await user.type(within(form).getByLabelText('Duração da consulta (minutos)'), '32');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText('Use múltiplos de 5 minutos.')).toBeInTheDocument();
    expect(within(form).getByText(/Use a sigla do conselho/)).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);

    await user.clear(within(form).getByLabelText('Conselho profissional'));
    await user.type(within(form).getByLabelText('Conselho profissional'), 'crm');
    await user.clear(within(form).getByLabelText('Duração da consulta (minutos)'));
    await user.type(within(form).getByLabelText('Duração da consulta (minutos)'), '30');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText('Já existe uma especialidade com esse nome.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      name: 'Cardiologia',
      council: 'CRM',
      appointmentDurationMin: 30,
    });
  });

  it('deactivates an item from its drawer and explains an item still in use', async () => {
    let saves = 0;
    const { calls } = serve({
      '/api/admin/specialties': () => ({ status: 200, body: page([specialty(1)]) }),
      '/api/admin/specialties/spec-1': () => {
        saves += 1;
        return saves === 1
          ? { status: 409, body: { message: 'Em uso.', code: 'IN_USE' } }
          : { status: 200, body: specialty(1, { isActive: false }) };
      },
    });
    const { user } = renderApp('/admin/configuracoes');
    await screen.findByText('Especialidade 1');
    await user.click(row('Especialidade 1'));
    const form = await findForm('Editar especialidade');
    const active = within(form).getByRole('switch', { name: 'Especialidade ativa' });

    expect(active).toBeChecked();
    await user.click(active);
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText(/Há agendamentos futuros ligados a este item/)).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ isActive: false });

    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Especialidade atualizada.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('form', { name: 'Editar especialidade' })).not.toBeInTheDocument(),
    );
  });

  it('checks unit hours and sends only the open days in minutes', async () => {
    const { calls } = serve({
      '/api/admin/units': (method) =>
        method === 'POST' ? { status: 201, body: unit() } : { status: 200, body: page([]) },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: 'Adicionar unidade' }));
    const form = await findForm('Nova unidade');

    await user.type(within(form).getByLabelText('Nome'), 'Unidade Central');
    await user.type(within(form).getByLabelText('Endereço'), 'Rua das Flores, 123');
    await user.type(within(form).getByLabelText('Telefone'), '(11) 3333-4444');
    await openTab(user, 'Horários');
    await user.click(within(form).getByRole('switch', { name: 'Segunda-feira' }));
    const opens = within(form).getByLabelText('Abre (Segunda-feira)');
    const closes = within(form).getByLabelText('Fecha (Segunda-feira)');
    await user.clear(closes);
    await user.type(closes, '0700');
    expect(closes).toHaveValue('07:00');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText('O fechamento precisa ser depois da abertura.')).toBeInTheDocument();

    await user.clear(opens);
    await user.type(opens, '08:00');
    await user.clear(closes);
    await user.type(closes, '18:00');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
        name: 'Unidade Central',
        address: 'Rua das Flores, 123',
        phone: '(11) 3333-4444',
        hours: [{ weekday: 1, openMin: 480, closeMin: 1080 }],
      }),
    );
  });

  it('fills the unit form with the formatted phone and closing at midnight', async () => {
    const { calls } = serve({
      '/api/admin/units': () => ({
        status: 200,
        body: page([unit({ hours: [{ weekday: 1, openMin: 480, closeMin: 1440 }] })]),
      }),
      '/api/admin/units/u1': () => ({
        status: 409,
        body: { message: 'Nome em uso.', code: 'NAME_TAKEN' },
      }),
    });
    const { user } = renderApp('/admin/configuracoes');
    await screen.findByText('Rua A, 1 · aberta 1 dia por semana');
    await user.click(row('Central'));
    const form = await findForm('Editar unidade');

    expect(within(form).getByLabelText('Telefone')).toHaveValue('(11) 3333-4444');
    await openTab(user, 'Horários');
    expect(within(form).getByText('08:00 – 24:00')).toBeInTheDocument();
    expect(within(form).queryByLabelText('Abre (Segunda-feira)')).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Horário de segunda-feira' }));
    expect(within(form).getByLabelText('Abre (Segunda-feira)')).toHaveValue('08:00');
    expect(within(form).getByLabelText('Fecha (Segunda-feira)')).toHaveValue('24:00');
    expect(within(form).getByRole('switch', { name: 'Terça-feira' })).not.toBeChecked();

    await user.click(within(form).getByRole('switch', { name: 'Terça-feira' }));
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText('Já existe um cadastro com esse nome.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      hours: [
        { weekday: 1, openMin: 480, closeMin: 1440 },
        { weekday: 2, openMin: 480, closeMin: 1080 },
      ],
    });
  });

  it('saves a changed policy from the bar above the navigation on the phone', async () => {
    const { calls } = serve({
      '/api/admin/policy': (method, body) =>
        method === 'PUT'
          ? { status: 200, body: { ...policy, ...(body as object) } }
          : { status: 200, body: policy },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: /^Reagendamentos 2 vezes/ }));

    expect(screen.queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /^3 vezes/ }));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Configurações salvas.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PUT')?.body).toEqual({
      appointmentLateWindowHours: 24,
      examLateWindowHours: 2,
      maxReschedules: 3,
      bookingHorizonDays: 60,
      minLeadMinutes: 60,
      maxActiveBookings: 5,
      maxActiveAppointments: 5,
      maxActiveExams: 5,
      reminderLeadHours: 24,
      notificationRetentionDays: 90,
      auditRetentionDays: 180,
      maxDoctorSpecialties: 2,
    });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument());
  });

  it('saves a changed policy from the page header on the desktop', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    const { calls } = serve({
      '/api/admin/policy': (method, body) =>
        method === 'PUT'
          ? { status: 200, body: { ...policy, ...(body as object) } }
          : { status: 200, body: policy },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: /^Agenda aberta 60 dias/ }));
    await user.click(screen.getByRole('option', { name: /^90 dias/ }));
    await user.click(screen.getByRole('button', { name: 'Salvar configurações' }));

    expect(await screen.findByText('Configurações salvas.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PUT')?.body).toMatchObject({ bookingHorizonDays: 90 });
    await waitFor(() => expect(document.getElementById('politica')).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Salvar configurações' })).not.toBeInTheDocument();
  });

  it('takes the header save button out of reach while it fades away', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY || query === MOTION_QUERY);
    serve({
      '/api/admin/policy': (method, body) =>
        method === 'PUT'
          ? { status: 200, body: { ...policy, ...(body as object) } }
          : { status: 200, body: policy },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: /^Agenda aberta 60 dias/ }));
    await user.click(screen.getByRole('option', { name: /^90 dias/ }));
    const button = screen.getByRole('button', { name: 'Salvar configurações' });
    expect(button).not.toHaveAttribute('inert');
    await user.click(button);

    await waitFor(() => expect(button).toHaveAttribute('inert'));
    await waitFor(() => expect(button).not.toBeInTheDocument());
  });

  it('saves the active booking limits with every policy field', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    const { calls } = serve({
      '/api/admin/policy': (method, body) =>
        method === 'PUT'
          ? { status: 200, body: { ...policy, ...(body as object) } }
          : { status: 200, body: { ...policy, maxActiveExams: 7 } },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(
      await screen.findByRole('button', { name: /^Agendamentos ativos por paciente 5 agendamentos/ }),
    );
    await user.click(screen.getByRole('option', { name: /^10 agendamentos/ }));
    await user.click(screen.getByRole('button', { name: /^Consultas ativas por paciente 5 consultas/ }));
    await user.click(screen.getByRole('option', { name: /^1 consulta$/ }));
    await user.click(screen.getByRole('button', { name: /^Exames ativos por paciente 7 exames/ }));
    expect(screen.getByRole('option', { name: /^7 exames/ })).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /^50 exames/ }));
    await user.click(screen.getByRole('button', { name: 'Salvar configurações' }));

    expect(await screen.findByText('Configurações salvas.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PUT')?.body).toEqual({
      appointmentLateWindowHours: 24,
      examLateWindowHours: 2,
      maxReschedules: 2,
      bookingHorizonDays: 60,
      minLeadMinutes: 60,
      maxActiveBookings: 10,
      maxActiveAppointments: 1,
      maxActiveExams: 50,
      reminderLeadHours: 24,
      notificationRetentionDays: 90,
      auditRetentionDays: 180,
      maxDoctorSpecialties: 2,
    });
  });

  it('saves the specialty limit per doctor in its own group, explaining the default', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    const { calls } = serve({
      '/api/admin/policy': (method, body) =>
        method === 'PUT'
          ? { status: 200, body: { ...policy, ...(body as object) } }
          : { status: 200, body: policy },
    });
    const { user } = renderApp('/admin/configuracoes');

    const doctors = await screen.findByRole('region', { name: 'Médicos' });
    await user.click(
      within(doctors).getByRole('button', { name: /^Especialidades por médico 2 especialidades/ }),
    );
    expect(
      screen.getByRole('option', { name: /^2 especialidades\s*Regra do CFM para divulgação/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /^3 especialidades/ }));
    await user.click(screen.getByRole('button', { name: 'Salvar configurações' }));

    expect(await screen.findByText('Configurações salvas.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PUT')?.body).toMatchObject({ maxDoctorSpecialties: 3 });
  });

  it('groups the reminders, routines and data retention and saves them with the policy', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    const { calls } = serve({
      '/api/admin/policy': (method, body) =>
        method === 'PUT'
          ? { status: 200, body: { ...policy, ...(body as object) } }
          : { status: 200, body: { ...policy, auditRetentionDays: 400 } },
    });
    const { user } = renderApp('/admin/configuracoes');

    const routines = await screen.findByRole('region', { name: 'Lembretes' });
    const retention = screen.getByRole('region', { name: 'Retenção de dados' });
    await user.click(within(routines).getByRole('button', { name: /^Lembrete por e-mail 24 horas antes/ }));
    await user.click(screen.getByRole('option', { name: /^48 horas antes/ }));
    expect(within(routines).queryByRole('button', { name: /^Conclusão automática/ })).not.toBeInTheDocument();
    await user.click(within(retention).getByRole('button', { name: /^Notificações 90 dias/ }));
    await user.click(screen.getByRole('option', { name: /^1 ano/ }));
    await user.click(within(retention).getByRole('button', { name: /^Registros de auditoria 400 dias/ }));
    expect(screen.getByRole('option', { name: /^400 dias/ })).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /^5 anos/ }));
    await user.click(screen.getByRole('button', { name: 'Salvar configurações' }));

    expect(await screen.findByText('Configurações salvas.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PUT')?.body).toMatchObject({
      reminderLeadHours: 48,
      notificationRetentionDays: 365,
      auditRetentionDays: 1825,
    });
  });

  it('keeps the changes and the save bar when saving the policy fails', async () => {
    serve({
      '/api/admin/policy': (method) =>
        method === 'PUT'
          ? { status: 503, body: { message: 'Indisponível.', code: 'SERVICE_UNAVAILABLE' } }
          : { status: 200, body: policy },
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: /^Reagendamentos 2 vezes/ }));
    await user.click(screen.getByRole('option', { name: /^3 vezes/ }));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(
      await within(screen.getByRole('form', { name: 'Regras da clínica' })).findByRole('alert'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Reagendamentos 3 vezes/ })).toBeInTheDocument();
  });

  it('explains an item that no longer exists when saving it', async () => {
    serve({
      '/api/admin/specialties': () => ({ status: 200, body: page([specialty(1)]) }),
      '/api/admin/specialties/spec-1': () => ({
        status: 404,
        body: { message: 'Specialty not found.', code: 'NOT_FOUND' },
      }),
    });
    const { user } = renderApp('/admin/configuracoes');
    await screen.findByText('Especialidade 1');
    await user.click(row('Especialidade 1'));
    const form = await findForm('Editar especialidade');
    await user.type(within(form).getByLabelText('Nome'), ' Geral');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await within(form).findByText('Este item não existe mais. Atualize a lista.')).toBeInTheDocument();
  });

  it('opens the offers of the unit in the URL', async () => {
    serve({
      '/api/admin/units': () => ({ status: 200, body: page([unit()]) }),
      '/api/admin/units/u1/exam-offers': () => ({
        status: 200,
        body: [{ examTypeId: 'e1', examTypeName: 'Raio-X', capacityPerSlot: 2, isActive: false }],
      }),
    });
    renderApp('/admin/configuracoes/ofertas?unidade=u1');

    expect(await screen.findByText('2 ao mesmo tempo')).toBeInTheDocument();
    expect(within(row('Raio-X', 'ofertas')).getByText('Inativo')).toBeInTheDocument();
  });

  it('offers only active exam types not yet offered and edits an existing offer', async () => {
    const { calls } = serve({
      '/api/admin/units': () => ({ status: 200, body: page([unit()]) }),
      '/api/admin/exam-types': () => ({
        status: 200,
        body: page([
          examType('e1', 'Raio-X'),
          examType('e2', 'Tomografia', false),
          examType('e3', 'Ultrassom'),
        ]),
      }),
      '/api/admin/units/u1/exam-offers': () => ({
        status: 200,
        body: [{ examTypeId: 'e1', examTypeName: 'Raio-X', capacityPerSlot: 2, isActive: true }],
      }),
      '/api/admin/units/u1/exam-offers/e1': () => ({
        status: 409,
        body: { message: 'Inativo.', code: 'EXAM_TYPE_INACTIVE' },
      }),
    });
    const { user, router } = renderApp('/admin/configuracoes');

    await user.click(await screen.findByRole('button', { name: /^Unidade Escolha a unidade/ }));
    await user.click(await screen.findByRole('option', { name: /^Central/ }));
    expect(router.state.location.search).toBe('?unidade=u1');
    expect(await screen.findByText('2 ao mesmo tempo')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Oferecer exame' }));
    const create = await findForm('Oferecer exame');
    await user.click(within(create).getByRole('button', { name: /^Exame Escolha o exame/ }));
    const options = within(await screen.findByRole('listbox', { name: 'Exame' })).getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveAccessibleName(/^Ultrassom/);
    await user.keyboard('{Escape}');
    await user.click(within(create).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() =>
      expect(screen.queryByRole('form', { name: 'Oferecer exame' })).not.toBeInTheDocument(),
    );

    await user.click(row('Raio-X', 'ofertas'));
    const edit = await findForm('Editar Raio-X');
    expect(within(edit).getByLabelText('Exame')).toHaveValue('Raio-X');
    const capacity = within(edit).getByLabelText('Exames ao mesmo tempo');
    await user.clear(capacity);
    await user.type(capacity, '3');
    await user.click(within(edit).getByRole('button', { name: 'Salvar' }));

    expect(
      await within(edit).findByText('Este tipo de exame está desativado. Ative-o antes de oferecê-lo.'),
    ).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PUT')?.body).toEqual({ capacityPerSlot: 3, isActive: true });
  });

  it('disables saving a new offer when every active exam type is already offered', async () => {
    serveOffer();
    const { user } = renderApp('/admin/configuracoes/ofertas?unidade=u1');

    expect(await screen.findByText('2 ao mesmo tempo')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Oferecer exame' }));
    const create = await findForm('Oferecer exame');

    expect(
      within(create).getByText('Todos os tipos de exame ativos já são oferecidos nesta unidade.'),
    ).toBeInTheDocument();
    expect(within(create).getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('refreshes only the matching active catalog used by booking after saving an item', async () => {
    serve({
      '/api/admin/specialties': (method) =>
        method === 'POST' ? { status: 201, body: specialty(1) } : { status: 200, body: page([]) },
    });
    const { user, queryClient } = renderApp('/admin/configuracoes');
    queryClient.setQueryData(['catalog', 'active-specialties'], []);
    queryClient.setQueryData(['catalog', 'active-units', 'e1'], []);
    queryClient.setQueryData(['catalog', 'active-exam-types'], []);

    await user.click(await screen.findByRole('button', { name: 'Adicionar especialidade' }));
    const form = await findForm('Nova especialidade');
    await user.type(within(form).getByLabelText('Nome'), 'Cardiologia');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    await waitFor(() =>
      expect(queryClient.getQueryState(['catalog', 'active-specialties'])?.isInvalidated).toBe(true),
    );
    expect(queryClient.getQueryState(['catalog', 'active-units', 'e1'])?.isInvalidated).toBe(false);
    expect(queryClient.getQueryState(['catalog', 'active-exam-types'])?.isInvalidated).toBe(false);
  });

  it('loads every page of units for the offers picker', async () => {
    serve({
      '/api/admin/units': (_method, _body, url) =>
        url.searchParams.get('page') === '2'
          ? { status: 200, body: page([unit({ id: 'u51', name: 'Filial 51' })], 51, 2) }
          : { status: 200, body: page([unit()], 51) },
    });
    const { user } = renderApp('/admin/configuracoes');

    await user.click(await screen.findByRole('button', { name: /^Unidade Escolha a unidade/ }));

    expect(await screen.findByRole('option', { name: /^Filial 51/ })).toBeInTheDocument();
  });

  it.each([
    ['specialty', 'Adicionar especialidade', 'Nova especialidade', 'Cardiologia', '/api/admin/specialties'],
    ['unit', 'Adicionar unidade', 'Nova unidade', 'Filial', '/api/admin/units'],
  ])('refreshes users and doctor schedules after saving a %s', async (_kind, add, formName, name, path) => {
    serve({
      [path]: (method) =>
        method === 'POST' ? { status: 201, body: unit() } : { status: 200, body: page([]) },
    });
    const { user, queryClient } = renderApp('/admin/configuracoes');
    queryClient.setQueryData(['admin-users', 'list', {}], []);
    queryClient.setQueryData(['doctor-schedule'], []);
    queryClient.setQueryData(['doctor-time-off'], []);

    await user.click(await screen.findByRole('button', { name: add }));
    const form = await findForm(formName);
    await user.type(within(form).getByLabelText('Nome'), name);
    if (path.endsWith('units')) {
      await user.type(within(form).getByLabelText('Endereço'), 'Rua A, 1');
      await user.type(within(form).getByLabelText('Telefone'), '1133334444');
    }
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    await waitFor(() =>
      expect(queryClient.getQueryState(['admin-users', 'list', {}])?.isInvalidated).toBe(true),
    );
    expect(queryClient.getQueryState(['doctor-schedule'])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(['doctor-time-off'])?.isInvalidated).toBe(false);
  });

  it('refreshes the units offering an exam after saving an offer', async () => {
    serveOffer({
      '/api/admin/units/u1/exam-offers/e1': () => ({
        status: 200,
        body: { examTypeId: 'e1', examTypeName: 'Raio-X', capacityPerSlot: 3, isActive: true },
      }),
    });
    const { user, queryClient } = renderApp('/admin/configuracoes/ofertas?unidade=u1');
    queryClient.setQueryData(['catalog', 'active-units', 'e1'], []);
    queryClient.setQueryData(['catalog', 'active-specialties'], []);

    expect(await screen.findByText('2 ao mesmo tempo')).toBeInTheDocument();
    await user.click(row('Raio-X', 'ofertas'));
    const edit = await findForm('Editar Raio-X');
    await user.click(within(edit).getByRole('button', { name: 'Salvar' }));

    await waitFor(() =>
      expect(queryClient.getQueryState(['catalog', 'active-units', 'e1'])?.isInvalidated).toBe(true),
    );
    expect(queryClient.getQueryState(['catalog', 'active-specialties'])?.isInvalidated).toBe(false);
  });
});

describe('admin settings in English', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('pt'));
  });

  it('shows the sections, statuses, hours and policy rows in English', async () => {
    serve({
      '/api/admin/specialties': () => ({
        status: 200,
        body: page([specialty(1, { isActive: false, council: 'CRN' })]),
      }),
      '/api/admin/units': () => ({
        status: 200,
        body: page([
          unit({ hours: [{ weekday: 1, openMin: 480, closeMin: 1080 }] }),
          unit({ id: 'u2', name: 'North' }),
        ]),
      }),
    });
    const { user } = renderApp('/admin/configuracoes');
    await screen.findByText('Especialidade 1');
    await act(() => i18n.changeLanguage('en'));

    expect(await screen.findByText('CRN · 30-min appointments')).toBeInTheDocument();
    expect(within(row('Especialidade 1')).getByText('Inactive')).toBeInTheDocument();
    expect(screen.getByText('Rua A, 1 · open 1 day a week')).toBeInTheDocument();
    expect(screen.getByText('Rua A, 1 · no hours set')).toBeInTheDocument();
    for (const title of ['Specialties', 'Locations', 'Exams by location', 'Integrations', 'Scheduling']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
    expect(screen.getByRole('tab', { name: 'Scheduling' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('How many days ahead the patient can book.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Open schedule/ })).toHaveTextContent('60 days');
    expect(screen.getByRole('button', { name: /^Minimum lead time/ })).toHaveTextContent('1 hour');
    expect(screen.getByRole('button', { name: /^Appointment cancellation deadline/ })).toHaveTextContent(
      '24 hours before',
    );
    expect(screen.getByRole('region', { name: 'Reminders' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Automatic completion/ })).not.toBeInTheDocument();
    expect(screen.getByText('Choose a location to see the exams it offers.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add location' }));
    const form = await findForm('New location');
    await openTab(user, 'Hours');
    expect(within(form).getByText('Opening hours')).toBeInTheDocument();
    expect(within(form).getAllByText('Closed')).toHaveLength(7);
    expect(within(form).getByRole('switch', { name: 'Monday' })).toBeInTheDocument();
  });

  it('validates a new specialty in English', async () => {
    serve({});
    const { user } = renderApp('/admin/configuracoes');
    await screen.findByRole('button', { name: 'Adicionar especialidade' });
    await act(() => i18n.changeLanguage('en'));
    await user.click(screen.getByRole('button', { name: 'Add specialty' }));
    const form = await findForm('New specialty');

    await user.clear(within(form).getByLabelText('Appointment length (minutes)'));
    await user.type(within(form).getByLabelText('Appointment length (minutes)'), '17');
    await user.click(within(form).getByRole('button', { name: 'Save' }));

    expect(await within(form).findByText('Enter the name (2 to 80 characters).')).toBeInTheDocument();
    expect(within(form).getByText('Use multiples of 5 minutes.')).toBeInTheDocument();
  });
});

describe('catalog translations', () => {
  const SUGGEST = '/api/admin/translations/suggest';

  const translatedSpecialty = (overrides: Record<string, unknown> = {}) =>
    specialty(1, {
      name: 'Cardiologia',
      translations: { pt: { name: 'Cardiologia' }, en: { name: 'Cardiology' } },
      ...overrides,
    });

  const openSpecialty = async (
    body: ReturnType<typeof specialty>,
    routes: Parameters<typeof serve>[0] = {},
    english = false,
  ) => {
    const served = serve({
      '/api/admin/specialties': () => ({ status: 200, body: page([body]) }),
      '/api/admin/specialties/spec-1': () => ({ status: 200, body }),
      ...routes,
    });
    const rendered = renderApp('/admin/configuracoes');
    await screen.findByText(body.name);
    if (english) await act(() => i18n.changeLanguage('en'));
    await rendered.user.click(row(body.name, 'especialidades'));
    return {
      ...served,
      ...rendered,
      form: await findForm(english ? 'Edit specialty' : 'Editar especialidade'),
    };
  };

  afterEach(async () => {
    await act(() => i18n.changeLanguage('pt'));
  });

  it('shows the translation in the other language and flags a stale one', async () => {
    const { form } = await openSpecialty(
      translatedSpecialty({ staleTranslations: [{ locale: 'en', field: 'name' }] }),
    );

    expect(within(form).getByLabelText('Nome')).toHaveValue('Cardiologia');
    expect(within(form).getByRole('group', { name: 'English' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Nome (English)')).toHaveValue('Cardiology');
    expect(within(form).getByLabelText('Nome (English)')).toHaveAccessibleDescription(
      'O texto original mudou depois desta tradução. Revise e salve de novo.',
    );
    expect(within(form).getByLabelText('Nome')).not.toHaveAccessibleDescription(/mudou/);
  });

  it('keeps a stale translation by sending the same text again', async () => {
    const { user, form, calls } = await openSpecialty(
      translatedSpecialty({ staleTranslations: [{ locale: 'en', field: 'name' }] }),
    );
    const save = within(form).getByRole('button', { name: 'Salvar' });
    const field = within(form).getByLabelText('Nome (English)');

    expect(save).toBeDisabled();
    await user.click(within(form).getByRole('button', { name: 'Manter tradução de Nome' }));

    expect(field).toHaveFocus();
    expect(field).not.toHaveAccessibleDescription(/mudou/);
    expect(within(form).queryByRole('button', { name: 'Manter tradução de Nome' })).not.toBeInTheDocument();
    expect(save).toBeEnabled();
    await user.click(save);

    expect(await screen.findByText('Especialidade atualizada.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      translations: { en: { name: 'Cardiology' } },
    });
  });

  it('fills the translation from the suggestion and sends only what changed', async () => {
    const { user, form, calls } = await openSpecialty(specialty(1, { name: 'Cardiologia' }), {
      [SUGGEST]: () => ({ status: 200, body: { text: 'Cardiology', from: 'pt' } }),
    });
    const field = within(form).getByLabelText('Nome (English)');

    expect(field).toHaveValue('');
    await user.click(within(form).getByRole('button', { name: 'Sugerir tradução de Nome' }));

    await waitFor(() => expect(field).toHaveValue('Cardiology'));
    expect(calls.find((call) => call.url.pathname === SUGGEST)?.body).toEqual({
      text: 'Cardiologia',
      from: 'pt',
      to: 'en',
    });
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Especialidade atualizada.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      translations: { en: { name: 'Cardiology' } },
    });
  });

  it('explains when no suggestion is available', async () => {
    const { user, form } = await openSpecialty(specialty(1, { name: 'Cardiologia' }), {
      [SUGGEST]: () => ({ status: 200, body: { text: null, from: null } }),
    });

    await user.click(within(form).getByRole('button', { name: 'Sugerir tradução de Nome' }));

    expect(
      await within(form).findByText('Nenhuma sugestão disponível agora. Escreva a tradução.'),
    ).toBeInTheDocument();
    expect(within(form).getByLabelText('Nome (English)')).toHaveValue('');
  });

  it('sends the changed exam fields with the cleared and edited translations', async () => {
    const { calls } = serve({
      '/api/admin/exam-types': () => ({
        status: 200,
        body: page([
          {
            ...examType('e1', 'Hemograma'),
            preparationNotes: 'Jejum de 8 horas.',
            translations: {
              pt: { name: 'Hemograma', preparationNotes: 'Jejum de 8 horas.' },
              en: { name: 'Blood count', preparationNotes: 'Fast for 8 hours.' },
            },
          },
        ]),
      }),
      '/api/admin/exam-types/e1': () => ({ status: 200, body: examType('e1', 'Hemograma') }),
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: /^Hemograma/ }));
    const form = await findForm('Editar tipo de exame');
    const duration = within(form).getByLabelText('Duração (minutos)');

    await user.clear(duration);
    await user.type(duration, '20');
    await user.clear(within(form).getByLabelText('Nome (English)'));
    await user.clear(within(form).getByLabelText('Preparo (English)'));
    await user.type(within(form).getByLabelText('Preparo (English)'), 'Fast for 12 hours.');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Tipo de exame atualizado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      durationMin: 20,
      translations: { en: { name: null, preparationNotes: 'Fast for 12 hours.' } },
    });
  });

  it('edits the Portuguese original from the English interface', async () => {
    const { user, form, calls } = await openSpecialty(translatedSpecialty({ name: 'Cardiology' }), {}, true);

    expect(within(form).getByLabelText('Name')).toHaveValue('Cardiology');
    expect(within(form).getByRole('group', { name: 'Português (original)' })).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Suggest translation for Name' })).toBeInTheDocument();
    const original = within(form).getByLabelText('Name (Português)');
    expect(original).toHaveValue('Cardiologia');
    expect(original).toHaveAttribute('lang', 'pt-BR');

    await user.type(original, ' Clínica');
    await user.click(within(form).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Specialty updated.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      translations: { pt: { name: 'Cardiologia Clínica' } },
    });
  });

  it('reopens the form in the new language and saves for it', async () => {
    const { user, form, calls } = await openSpecialty(translatedSpecialty());
    expect(within(form).getByLabelText('Nome (English)')).toHaveValue('Cardiology');

    await act(() => i18n.changeLanguage('en'));
    const english = await findForm('Edit specialty');

    expect(within(english).getByLabelText('Name')).toHaveValue('Cardiology');
    expect(within(english).getByRole('group', { name: 'Português (original)' })).toBeInTheDocument();
    expect(within(english).getByLabelText('Name (Português)')).toHaveValue('Cardiologia');
    await user.type(within(english).getByLabelText('Name'), ' Care');
    await user.click(within(english).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Specialty updated.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ name: 'Cardiology Care' });
  });

  it('marks the main text language and hides its stale hint once edited', async () => {
    const { user, form } = await openSpecialty(
      translatedSpecialty({ sourceLocale: 'en', staleTranslations: [{ locale: 'pt', field: 'name' }] }),
    );
    const main = within(form).getByLabelText('Nome');

    expect(main).toHaveAttribute('lang', 'pt-BR');
    expect(main).toHaveAccessibleDescription(
      'O texto original mudou depois desta tradução. Revise e salve de novo.',
    );
    expect(within(form).getByRole('group', { name: 'English (original)' })).toBeInTheDocument();
    await user.type(main, ' Geral');

    expect(main).not.toHaveAccessibleDescription(/mudou/);
  });

  it('keeps what the admin typed when a suggestion arrives late', async () => {
    const { user, form, fetchMock } = await openSpecialty(specialty(1, { name: 'Cardiologia' }), {
      [SUGGEST]: () => ({ status: 200, body: { text: 'Cardiology', from: 'pt' } }),
    });
    const held = holdRequests(fetchMock, (path) => path === SUGGEST);
    const field = within(form).getByLabelText('Nome (English)');

    await user.click(within(form).getByRole('button', { name: 'Sugerir tradução de Nome' }));
    await waitFor(() => expect(held).toHaveLength(1));
    await user.type(field, 'Heart care');
    act(() => held[0]?.release());

    await waitFor(() =>
      expect(within(form).getByRole('button', { name: 'Sugerir tradução de Nome' })).not.toHaveAttribute(
        'aria-busy',
      ),
    );
    expect(field).toHaveValue('Heart care');
  });

  it('clears and explains the translation of an emptied main text and does not send it', async () => {
    const { calls } = serve({
      '/api/admin/exam-types': () => ({
        status: 200,
        body: page([
          {
            ...examType('e1', 'Hemograma'),
            preparationNotes: 'Jejum de 8 horas.',
            translations: {
              pt: { name: 'Hemograma', preparationNotes: 'Jejum de 8 horas.' },
              en: { name: 'Blood count', preparationNotes: 'Fast for 8 hours.' },
            },
          },
        ]),
      }),
      '/api/admin/exam-types/e1': () => ({ status: 200, body: examType('e1', 'Hemograma') }),
    });
    const { user } = renderApp('/admin/configuracoes');
    await user.click(await screen.findByRole('button', { name: /^Hemograma/ }));
    const form = await findForm('Editar tipo de exame');
    const translated = within(form).getByLabelText('Preparo (English)');

    await user.clear(within(form).getByLabelText('Preparo (opcional)'));

    await waitFor(() => expect(translated).toHaveValue(''));
    expect(translated).toBeDisabled();
    expect(translated).toHaveAccessibleDescription('Preencha o texto principal antes de traduzir.');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Tipo de exame atualizado.')).toBeInTheDocument();
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ preparationNotes: null });
  });
});
