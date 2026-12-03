import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import openapi from '@lib/api/openapi.json';
import { stubMatchMedia } from '@/test/match-media';
import { chooseOption } from '@/test/dropdown';
import { renderApp, serveApi, testUser, type ApiRoute } from '@/test/render-app';
import { i18n } from '@lib/i18n';
import { DESKTOP_QUERY } from '@hooks/useMediaQuery';
import { ACTION_LABELS, metadataRows } from './audit-catalog';

const PATH = '/api/admin/audit-logs';

const entry = (overrides: Record<string, unknown> = {}) => ({
  id: '0190c2a0-0000-7000-8000-000000000001',
  createdAt: '2026-11-15T14:32:00.000Z',
  actorType: 'user',
  actor: { id: 'a1', fullName: 'Marina Costa', email: 'marina@email.com' },
  action: 'user.updated',
  entityType: 'user',
  entityId: 'u1',
  metadata: { fields: ['fullName', 'email'] },
  ip: '203.0.113.7',
  ...overrides,
});

const serve = (audit: ApiRoute) => serveApi(['admin'], { [PATH]: audit });

const auditCalls = (calls: ReturnType<typeof serve>['calls']) =>
  calls.filter((call) => call.url.pathname === PATH).map((call) => call.url.searchParams);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-15T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('admin audit log', () => {
  it('names every action of the catalog in Portuguese', () => {
    const parameter = openapi.paths[PATH].get.parameters.find((item) => item.name === 'action');
    const actions = (parameter?.schema as { enum: string[] }).enum;

    expect(actions.length).toBeGreaterThan(30);
    expect(Object.keys(ACTION_LABELS).sort()).toEqual([...actions].sort());
  });

  it('writes the details with units, names and dates people can read', () => {
    expect(
      metadataRows({
        reminderLeadHours: 1,
        auditRetentionDays: 180,
        appointmentDurationMin: 30,
        activeDays: [1, 3],
        audienceRoles: 'patient,admin',
        severity: 'critical',
        isActive: false,
        endsAt: null,
        cpf: { from: null, to: '***.982.247-**' },
      }).map(({ label, value }) => `${label}: ${value}`),
    ).toEqual([
      'Lembrete por e-mail: 1 hora',
      'Auditoria guardada: 180 dias',
      'Duração da consulta: 30 minutos',
      'Dias de atendimento: Segunda-feira e Quarta-feira',
      'Para quem: Paciente e Administrador',
      'Importância: Crítico',
      'Ativo: Não',
      'Fim: —',
      'CPF: — → ***.982.247-**',
    ]);
  });

  it('opens from the admin navigation and lists entries by day with who did what', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    serve(() => ({
      status: 200,
      body: {
        items: [
          entry(),
          entry({
            id: '0190c2a0-0000-7000-8000-000000000002',
            createdAt: '2026-11-14T12:05:00.000Z',
            actorType: 'system',
            actor: null,
            action: 'policy.updated',
            entityType: 'settings',
          }),
        ],
        nextCursor: null,
      },
    }));
    const { user, router } = renderApp('/admin');

    await user.click((await screen.findAllByRole('link', { name: 'Auditoria' }))[0]!);

    expect(await screen.findByRole('heading', { level: 1, name: 'Auditoria' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/auditoria');
    const today = within(await screen.findByRole('list', { name: 'Hoje' }));
    expect(today.getByRole('button', { name: /Conta alterada/ })).toHaveTextContent('Marina Costa');
    const yesterday = within(screen.getByRole('list', { name: 'Ontem' }));
    expect(yesterday.getByRole('button', { name: /Regras da clínica alteradas/ })).toHaveTextContent(
      'Rotina automática',
    );
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page');
  });

  it('pages through older entries with the cursor of the previous page', async () => {
    const { calls } = serve((_method, _body, url) =>
      url.searchParams.get('cursor') === 'c1'
        ? {
            status: 200,
            body: {
              items: [
                entry({ id: 'e2', action: 'unit.created', entityType: 'unit', metadata: { name: 'Centro' } }),
              ],
              nextCursor: null,
            },
          }
        : { status: 200, body: { items: [entry()], nextCursor: 'c1' } },
    );
    const { user } = renderApp('/admin/auditoria');

    await user.click(await screen.findByRole('button', { name: 'Página 2' }));

    expect(await screen.findByRole('button', { name: /Unidade criada/ })).toHaveTextContent('Centro');
    expect(screen.queryByRole('button', { name: /Conta alterada/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próxima página' })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', { name: 'Página 1' }));
    expect(await screen.findByRole('button', { name: /Conta alterada/ })).toBeInTheDocument();
    const cursors = auditCalls(calls).map((params) => params.get('cursor'));
    expect(cursors.filter((cursor) => cursor !== null)).toEqual(['c1']);
    expect(auditCalls(calls).every((params) => params.get('limit') === '10')).toBe(true);
  });

  it('filters by period, action and kind of item', async () => {
    const { calls } = serve(() => ({ status: 200, body: { items: [entry()], nextCursor: null } }));
    const { user, router } = renderApp('/admin/auditoria');
    await screen.findByRole('button', { name: /Conta alterada/ });

    expect(screen.getByRole('radio', { name: 'Tudo' })).toBeChecked();
    expect(auditCalls(calls)[0]?.get('from')).toBeNull();

    await user.click(screen.getByRole('radio', { name: '7 dias' }));
    await chooseOption(user, screen.getByRole('button', { name: /^Ação/ }), 'Conta desativada');
    await chooseOption(user, screen.getByRole('button', { name: /^Tipo de item/ }), 'Unidade');

    await waitFor(() => {
      const last = auditCalls(calls).at(-1);
      expect(last?.get('from')).toBe('2026-11-09');
      expect(last?.get('to')).toBe('2026-11-15');
      expect(last?.get('action')).toBe('user.deactivated');
      expect(last?.get('entityType')).toBe('unit');
    });
    expect(router.state.location.search).toContain('acao=user.deactivated');
    await user.click(screen.getByRole('button', { name: /^Ação/ }));
    const action = await screen.findByRole('listbox', { name: 'Ação' });
    expect(within(action).getByRole('group', { name: 'Contas' })).toBeInTheDocument();
  });

  it('shows the details of an entry in a drawer with readable values', async () => {
    serve(() => ({
      status: 200,
      body: {
        items: [
          entry(),
          entry({
            id: 'e2',
            action: 'user.role_granted',
            metadata: { role: 'admin' },
            actor: null,
            ip: null,
          }),
        ],
        nextCursor: null,
      },
    }));
    const { user } = renderApp('/admin/auditoria');

    await user.click(await screen.findByRole('button', { name: /Conta alterada/ }));

    const drawer = within(await screen.findByRole('dialog', { name: 'Conta alterada' }));
    expect(drawer.getByText('Marina Costa')).toBeInTheDocument();
    expect(drawer.getByText('marina@email.com')).toBeInTheDocument();
    expect(drawer.getByText('203.0.113.7')).toBeInTheDocument();
    expect(drawer.getByText('Campos alterados')).toBeInTheDocument();
    expect(drawer.getByText('Nome e E-mail')).toBeInTheDocument();
    await user.click(drawer.getByRole('button', { name: 'Fechar' }));

    await user.click(screen.getByRole('button', { name: /Perfil concedido/ }));
    const granted = within(await screen.findByRole('dialog', { name: 'Perfil concedido' }));
    expect(granted.getByText('Administrador')).toBeInTheDocument();
    expect(granted.getByText('Conta removida')).toBeInTheDocument();
  });

  it('accepts a custom period back to the audit retention and never in the future', async () => {
    const { calls } = serve(() => ({ status: 200, body: { items: [entry()], nextCursor: null } }));
    const { user } = renderApp('/admin/auditoria');
    const form = within(await screen.findByRole('form', { name: 'Período personalizado' }));

    await user.type(form.getByLabelText('De'), '2026-11-10');
    await user.type(form.getByLabelText('Até'), '2026-11-16');
    await user.click(form.getByRole('button', { name: 'Aplicar' }));
    expect(await form.findByText('Escolha uma data dos últimos 1825 dias até hoje.')).toBeInTheDocument();

    await user.clear(form.getByLabelText('De'));
    await user.type(form.getByLabelText('De'), '2022-01-10');
    await user.clear(form.getByLabelText('Até'));
    await user.type(form.getByLabelText('Até'), '2026-11-15');
    await user.click(form.getByRole('button', { name: 'Aplicar' }));

    await waitFor(() => expect(auditCalls(calls).at(-1)?.get('from')).toBe('2022-01-10'));
    expect(auditCalls(calls).at(-1)?.get('to')).toBe('2026-11-15');
  });

  it('explains an empty result and recovers from an error', async () => {
    let fail = true;
    serve(() => (fail ? { status: 500 } : { status: 200, body: { items: [], nextCursor: null } }));
    const { user } = renderApp('/admin/auditoria');

    const retry = await screen.findByRole('button', { name: 'Tentar de novo' });
    fail = false;
    await user.click(retry);

    expect(await screen.findByText('Nenhum registro no período')).toBeInTheDocument();
  });

  it('reaches the audit log from the menu on the phone', async () => {
    serve(() => ({ status: 200, body: { items: [], nextCursor: null } }));
    const { user, router } = renderApp('/admin');

    const bar = within(await screen.findByRole('navigation', { name: 'Principal' }));
    await user.click(bar.getByRole('button', { name: 'Menu' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Menu' }));
    await user.click(sheet.getByRole('link', { name: 'Auditoria' }));

    expect(router.state.location.pathname).toBe('/admin/auditoria');
  });
});

describe('admin audit log in English', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('pt'));
  });

  it('names the actions, filters and details in English', async () => {
    await act(() => i18n.changeLanguage('en'));
    serveApi(
      ['admin'],
      {
        [PATH]: () => ({
          status: 200,
          body: {
            items: [entry({ metadata: { fields: ['fullName'], isActive: true, reminderLeadHours: 2 } })],
            nextCursor: null,
          },
        }),
      },
      { ...testUser(['admin']), locale: 'en' },
    );
    const { user } = renderApp('/admin/auditoria');

    expect(await screen.findByRole('heading', { level: 1, name: 'Audit log' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
    expect(screen.getByRole('button', { name: /^Item type/ })).toBeInTheDocument();
    const today = within(await screen.findByRole('list', { name: 'Today' }));
    await user.click(today.getByRole('button', { name: /Account updated/ }));

    const drawer = within(await screen.findByRole('dialog', { name: 'Account updated' }));
    expect(drawer.getByText('Accounts')).toBeInTheDocument();
    expect(drawer.getByText('IP address')).toBeInTheDocument();
    expect(drawer.getByText('Changed fields')).toBeInTheDocument();
    expect(drawer.getByText('Yes')).toBeInTheDocument();
    expect(drawer.getByText('2 hours')).toBeInTheDocument();
  });
});
