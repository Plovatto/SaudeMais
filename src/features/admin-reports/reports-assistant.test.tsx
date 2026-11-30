import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AssistantCard, AssistantMessage, AssistantState } from '@components/assistant/assistant-types';
import type * as EnvModule from '@config/env';
import { i18n } from '@lib/i18n';
import { adminInsights, adminOperations, adminReport } from '@/test/admin-report';
import { stubMatchMedia } from '@/test/match-media';
import { holdRequests, renderApp, serveApi, type ApiRoute, type MockResponse } from '@/test/render-app';
import { DOCK_QUERY, DOCK_STORAGE_KEY } from './useReportsAssistant';

vi.mock('@config/env', async (importOriginal) => {
  const actual = await importOriginal<typeof EnvModule>();
  return { env: { ...actual.env, assistant: true } };
});

const NOW = '2026-11-15T12:00:00.000Z';
const PAGE_PERIOD = { from: '2026-10-16', to: '2026-11-14' };

const reply = (id: string, text: string, cards: AssistantCard[] = []): AssistantMessage => ({
  id,
  author: 'model',
  text,
  cards,
  suggestions: [],
  createdAt: NOW,
});

const question = (id: string, text: string): AssistantMessage => ({ ...reply(id, text), author: 'user' });

const state = (overrides: Partial<AssistantState> = {}): AssistantState => ({
  enabled: true,
  consentRequired: false,
  usage: { used: 3, limit: 30 },
  messages: [],
  suggestions: [],
  ...overrides,
});

const ok = (body: unknown): MockResponse => ({ status: 200, body });

const noShows: AssistantCard = {
  type: 'metric',
  title: 'Taxa de faltas',
  format: 'percent',
  value: 12.5,
  current: { from: '2026-09-01', to: '2026-09-30' },
  previous: { from: '2026-08-01', to: '2026-08-31', value: 10 },
  delta: { absolute: 2.5, percent: 25 },
  better: 'down',
};

const applySeptember: AssistantCard = {
  type: 'buttons',
  buttons: [
    { label: 'Aplicar na página', action: { type: 'apply-period', from: '2026-09-01', to: '2026-09-30' } },
  ],
};

const answered = state({
  messages: [
    question('m1', 'Como foram as faltas em setembro?'),
    reply('m2', 'As faltas **subiram**.', [noShows, applySeptember]),
  ],
});

const summary = reply('s1', 'Faltas: subiram.', [
  {
    type: 'insights',
    period: PAGE_PERIOD,
    items: [
      {
        tone: 'negative',
        title: 'Mais faltas',
        text: 'A taxa subiu 2 pontos.',
        prompt: 'Por que as faltas subiram?',
      },
      {
        tone: 'positive',
        title: 'Agenda mais cheia',
        text: 'Consultas cresceram 12%.',
        prompt: 'Quais especialidades cresceram?',
      },
    ],
  },
]);

function serveReports(initial: AssistantState, routes: Record<string, ApiRoute> = {}) {
  return serveApi(['admin'], {
    '/api/admin/reports': () => ok(adminReport()),
    '/api/admin/reports/insights': () => ok(adminInsights()),
    '/api/admin/reports/operations': () => ok(adminOperations()),
    '/api/assistant/state': () => ok(initial),
    ...routes,
  });
}

const dock = async () =>
  within(await screen.findByRole('complementary', { name: 'Pergunte aos dados' }, { timeout: 10_000 }));

const messagesSent = (calls: ReturnType<typeof serveReports>['calls']) =>
  calls.filter(({ url }) => url.pathname === '/api/assistant/messages').map(({ body }) => body);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-15T15:00:00.000Z'));
  localStorage.clear();
  stubMatchMedia((query) => query === DOCK_QUERY);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('reports assistant', { timeout: 15_000 }, () => {
  it('docks beside the report and sends the page period with each question', async () => {
    const { calls } = serveReports(state(), {
      '/api/assistant/messages': (_method, body) =>
        ok({
          messages: [question('m1', (body as { text: string }).text), reply('m2', 'Pronto.')],
          usage: { used: 4, limit: 30 },
        }),
    });
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();

    expect(panel.getByText('Período da página: 16/10/2026 a 14/11/2026')).toBeInTheDocument();
    expect(panel.getByText('Perguntas usadas hoje: 3 de 30')).toBeInTheDocument();
    expect(panel.getByRole('heading', { name: 'O que você quer saber?' })).toBeVisible();
    await user.type(
      panel.getByRole('textbox', { name: 'Mensagem para o assistente' }),
      'Quantas faltas?{Enter}',
    );

    const conversation = await panel.findByRole('list', { name: 'Conversa com o assistente' });
    expect(await within(conversation).findByText('Pronto.')).toBeInTheDocument();
    expect(messagesSent(calls)).toEqual([
      {
        mode: 'reports',
        role: 'admin',
        text: 'Quantas faltas?',
        context: { screen: 'admin.reports', period: PAGE_PERIOD },
      },
    ]);
    expect(panel.getByText('Perguntas usadas hoje: 4 de 30')).toBeInTheDocument();
  });

  it('starts from the server suggestions', async () => {
    const { calls } = serveReports(state({ suggestions: ['O que mudou neste período?'] }), {
      '/api/assistant/messages': () =>
        ok({ messages: [reply('m2', 'Veja.')], usage: { used: 4, limit: 30 } }),
    });
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();

    await user.click(panel.getByRole('button', { name: 'O que mudou neste período?' }));

    await waitFor(() =>
      expect(messagesSent(calls)).toEqual([
        expect.objectContaining({
          text: 'O que mudou neste período?',
          context: { screen: 'admin.reports', period: PAGE_PERIOD },
        }),
      ]),
    );
  });

  it('collapses, remembers the choice and opens again from the header', async () => {
    serveReports(state());
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();
    const toggle = screen.getByRole('button', { name: 'Perguntar aos dados' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', 'pergunte-aos-dados');

    await user.click(panel.getByRole('button', { name: 'Recolher o painel de perguntas' }));

    await waitFor(() =>
      expect(screen.queryByRole('complementary', { name: 'Pergunte aos dados' })).toBeNull(),
    );
    expect(localStorage.getItem(DOCK_STORAGE_KEY)).toBe('false');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();

    await user.click(toggle);

    expect(await dock()).toBeTruthy();
    expect(localStorage.getItem(DOCK_STORAGE_KEY)).toBe('true');
  });

  it('generates the period summary and explores an insight', async () => {
    const { calls } = serveReports(state(), {
      '/api/assistant/reports/summary': () => ok({ message: summary, usage: { used: 4, limit: 30 } }),
      '/api/assistant/messages': () =>
        ok({ messages: [reply('m2', 'Por causa da dermatologia.')], usage: { used: 5, limit: 30 } }),
    });
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();
    const block = within(panel.getByRole('region', { name: 'O que mudou neste período' }));

    await user.click(block.getByRole('button', { name: 'Gerar resumo' }));

    expect(await block.findByText('Mais faltas')).toBeInTheDocument();
    expect(block.getByText('Agenda mais cheia')).toBeInTheDocument();
    expect(calls.find(({ url }) => url.pathname === '/api/assistant/reports/summary')?.body).toEqual(
      PAGE_PERIOD,
    );
    expect(panel.getByText('Perguntas usadas hoje: 4 de 30')).toBeInTheDocument();

    await user.click(block.getAllByRole('button', { name: 'Explorar' })[0]!);

    await waitFor(() =>
      expect(messagesSent(calls)).toEqual([
        expect.objectContaining({
          text: 'Por que as faltas subiram?',
          context: { screen: 'admin.reports', period: PAGE_PERIOD },
        }),
      ]),
    );
  });

  it('applies the card period to the whole report', async () => {
    const { calls } = serveReports(answered);
    const { user, router } = renderApp('/admin/relatorios');
    const panel = await dock();

    await user.click(await panel.findByRole('button', { name: 'Aplicar na página' }));

    await waitFor(() => expect(router.state.location.search).toBe('?de=2026-09-01&ate=2026-09-30'));
    await waitFor(() => {
      const last = calls.filter(({ url }) => url.pathname === '/api/admin/reports').at(-1)?.url;
      expect([last?.searchParams.get('from'), last?.searchParams.get('to')]).toEqual([
        '2026-09-01',
        '2026-09-30',
      ]);
    });
    expect(await screen.findByText('Relatório atualizado para 01/09/2026 a 30/09/2026.')).toBeInTheDocument();
    expect(panel.getByText('Período da página: 01/09/2026 a 30/09/2026')).toBeInTheDocument();
  });

  it('copies a plain-text version of the answer', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    serveReports(answered);
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();

    await user.click(await panel.findByRole('button', { name: 'Copiar a resposta' }));

    expect(writeText).toHaveBeenCalledWith(
      [
        'As faltas subiram.',
        'Taxa de faltas: 12,5% (+2,5 p.p.)\n01/09/2026 a 30/09/2026\nAntes: 10% (01/08/2026 a 31/08/2026)',
      ].join('\n\n'),
    );
    expect(await screen.findByText('Resposta copiada.')).toBeInTheDocument();
  });

  it('opens as a drawer on small screens and closes after applying a period', async () => {
    stubMatchMedia(() => false);
    serveReports(answered);
    const { user, router } = renderApp('/admin/relatorios');

    const toggle = await screen.findByRole('button', { name: 'Perguntar aos dados' }, { timeout: 10_000 });
    await user.click(toggle);
    const drawer = within(await screen.findByRole('dialog', { name: 'Pergunte aos dados' }));
    await user.click(await drawer.findByRole('button', { name: 'Aplicar na página' }));

    await waitFor(() => expect(router.state.location.search).toBe('?de=2026-09-01&ate=2026-09-30'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Pergunte aos dados' })).toBeNull());
    await waitFor(() => expect(toggle).toHaveFocus());
  });

  it('keeps a summary that arrives after the period changed out of the new period', async () => {
    const { fetchMock } = serveReports(answered, {
      '/api/assistant/reports/summary': () => ok({ message: summary, usage: { used: 4, limit: 30 } }),
    });
    const held = holdRequests(fetchMock, (path) => path === '/api/assistant/reports/summary');
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();
    const block = within(panel.getByRole('region', { name: 'O que mudou neste período' }));

    await user.click(block.getByRole('button', { name: 'Gerar resumo' }));
    await waitFor(() => expect(held).toHaveLength(1));
    await user.click(await panel.findByRole('button', { name: 'Aplicar na página' }));
    expect(
      await block.findByText('Destaques de 01/09/2026 a 30/09/2026 comparados ao período anterior.'),
    ).toBeInTheDocument();
    act(() => held[0]!.release());

    await waitFor(() => expect(panel.getByText('Perguntas usadas hoje: 4 de 30')).toBeInTheDocument());
    expect(block.queryByText('Mais faltas')).toBeNull();
    expect(block.getByRole('button', { name: 'Gerar resumo' })).toBeEnabled();
  });

  it('asks for a new summary after the interface language changes', async () => {
    serveReports(state(), {
      '/api/assistant/reports/summary': () => ok({ message: summary, usage: { used: 4, limit: 30 } }),
    });
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();
    await user.click(panel.getByRole('button', { name: 'Gerar resumo' }));
    expect(await panel.findByText('Mais faltas')).toBeInTheDocument();

    try {
      await act(() => i18n.changeLanguage('en'));

      expect(await panel.findByRole('button', { name: 'Generate summary' })).toBeInTheDocument();
      expect(panel.queryByText('Mais faltas')).toBeNull();
    } finally {
      await act(() => i18n.changeLanguage('pt'));
    }
  });

  it('stays out of the page when the assistant routes are missing', async () => {
    const { calls } = serveReports(state(), {
      '/api/assistant/state': () => ({ status: 404, body: { error: { code: 'NOT_FOUND', message: 'x' } } }),
    });
    renderApp('/admin/relatorios');

    expect(await screen.findByRole('heading', { name: 'Relatórios', level: 1 })).toBeInTheDocument();
    await waitFor(() =>
      expect(calls.filter(({ url }) => url.pathname === '/api/assistant/state')).not.toHaveLength(0),
    );
    expect(screen.queryByRole('button', { name: 'Perguntar aos dados' })).toBeNull();
    expect(screen.queryByRole('complementary', { name: 'Pergunte aos dados' })).toBeNull();
  });

  it('tells the admin to copy by hand when the clipboard refuses', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new DOMException('denied', 'NotAllowedError'),
    );
    serveReports(answered);
    const { user } = renderApp('/admin/relatorios');
    const panel = await dock();

    await user.click(await panel.findByRole('button', { name: 'Copiar a resposta' }));

    expect(
      await screen.findByText('Não foi possível copiar. Selecione o texto e copie manualmente.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Resposta copiada.')).toBeNull();
  });

  it('leaves focus alone when the window narrows and widens again', async () => {
    let wide = true;
    const listeners = new Set<() => void>();
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === DOCK_QUERY && wide,
        media: query,
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      })),
    );
    const resize = (next: boolean) =>
      act(() => {
        wide = next;
        listeners.forEach((listener) => listener());
      });
    serveReports(state());
    renderApp('/admin/relatorios');
    await dock();
    const toggle = screen.getByRole('button', { name: 'Perguntar aos dados' });
    toggle.focus();

    resize(false);
    resize(true);

    expect(await dock()).toBeTruthy();
    expect(toggle).toHaveFocus();
  });

  it('explains why the summary is locked once the daily limit is used up', async () => {
    serveReports(state({ usage: { used: 30, limit: 30 } }));
    renderApp('/admin/relatorios');
    const panel = await dock();
    const block = within(panel.getByRole('region', { name: 'O que mudou neste período' }));

    const generate = block.getByRole('button', { name: 'Gerar resumo' });

    expect(generate).toBeDisabled();
    expect(generate).toHaveAccessibleDescription('O limite de hoje acabou. Você pode gerar o resumo amanhã.');
  });
});
