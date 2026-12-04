import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AssistantCard, AssistantMessage, AssistantState } from '@components/assistant/assistant-types';
import type * as EnvModule from '@config/env';
import { queryKeys } from '@lib/query-keys';
import {
  apiError,
  holdRequests,
  renderApp,
  serveApi,
  type ApiRoute,
  type MockResponse,
} from '@/test/render-app';

vi.mock('@config/env', async (importOriginal) => {
  const actual = await importOriginal<typeof EnvModule>();
  return { env: { ...actual.env, assistant: true } };
});

const NOW = '2026-11-29T12:00:00.000Z';

const reply = (id: string, text: string, extra: Partial<AssistantMessage> = {}): AssistantMessage => ({
  id,
  author: 'model',
  text,
  cards: [],
  suggestions: [],
  createdAt: NOW,
  ...extra,
});

const question = (id: string, text: string): AssistantMessage => ({ ...reply(id, text), author: 'user' });

const state = (overrides: Partial<AssistantState> = {}): AssistantState => ({
  enabled: true,
  consentRequired: false,
  usage: { used: 3, limit: 50 },
  messages: [],
  suggestions: [],
  ...overrides,
});

const ok = (body?: unknown): MockResponse => ({ status: body === undefined ? 204 : 200, body });

function serveAssistant(initial: AssistantState, routes: Record<string, ApiRoute> = {}) {
  return serveApi(['patient'], {
    '/api/assistant/state': () => ok(initial),
    ...routes,
  });
}

async function openAssistant() {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Abrir o Assistente Saúde+' }, { timeout: 10_000 }),
  );
  return within(await screen.findByRole('dialog', { name: 'Assistente Saúde+' }));
}

const confirmCard = (state: 'pending' | 'confirmed' = 'pending'): AssistantCard => ({
  type: 'confirm',
  actionId: 'act-1',
  title: 'Cancelar consulta',
  fields: [{ label: 'Médica', value: 'Dra. Joana' }],
  state,
});

describe('assistant widget', { timeout: 15_000 }, () => {
  it('stays hidden when the assistant is turned off', async () => {
    const { calls } = serveAssistant(state({ enabled: false }));
    renderApp('/paciente/perfil');
    await waitFor(() => expect(calls.some(({ url }) => url.pathname === '/api/assistant/state')).toBe(true), {
      timeout: 10_000,
    });
    expect(screen.queryByRole('button', { name: 'Abrir o Assistente Saúde+' })).not.toBeInTheDocument();
  });

  it('asks for the first-use notice before showing the composer', async () => {
    const { calls } = serveAssistant(state({ consentRequired: true }), {
      '/api/assistant/consent': () => ok(),
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();

    expect(assistant.getByRole('heading', { name: 'Como posso ajudar?' })).toBeVisible();
    expect(assistant.queryByRole('textbox', { name: 'Mensagem para o assistente' })).not.toBeInTheDocument();
    await userEvent.click(assistant.getByRole('button', { name: 'Entendi' }));

    expect(await assistant.findByRole('textbox', { name: 'Mensagem para o assistente' })).toBeVisible();
    expect(
      calls.some(({ method, url }) => method === 'POST' && url.pathname === '/api/assistant/consent'),
    ).toBe(true);
  });

  it('sends a message with Enter, shows it at once and renders the reply', async () => {
    const { calls } = serveAssistant(state(), {
      '/api/assistant/messages': (_method, body) =>
        ok({
          messages: [
            question('m1', (body as { text: string }).text),
            reply('m2', 'Sua próxima consulta é **amanhã**.', { suggestions: ['Remarcar'] }),
          ],
          usage: { used: 4, limit: 50 },
        }),
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    const input = assistant.getByRole('textbox', { name: 'Mensagem para o assistente' });
    expect(input).toHaveFocus();

    await userEvent.type(input, 'Qual é minha próxima consulta?{Enter}');

    expect(assistant.getByText('Qual é minha próxima consulta?')).toBeVisible();
    expect(await assistant.findByText('amanhã')).toBeVisible();
    expect(assistant.getByRole('button', { name: 'Remarcar' })).toBeVisible();
    expect(input).toHaveValue('');
    const sent = calls.find(({ url }) => url.pathname === '/api/assistant/messages');
    expect(sent?.body).toEqual({
      mode: 'help',
      role: 'patient',
      text: 'Qual é minha próxima consulta?',
      context: { screen: 'patient.profile' },
    });
  });

  it('keeps Shift+Enter as a new line', async () => {
    serveAssistant(state());
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    const input = assistant.getByRole('textbox', { name: 'Mensagem para o assistente' });
    await userEvent.type(input, 'linha um{Shift>}{Enter}{/Shift}linha dois');
    expect(input).toHaveValue('linha um\nlinha dois');
  });

  it('starts a conversation from a suggestion chip', async () => {
    const { calls } = serveAssistant(state({ suggestions: ['Quero marcar um exame'] }), {
      '/api/assistant/messages': () =>
        ok({
          messages: [question('m1', 'Quero marcar um exame'), reply('m2', 'Claro.')],
          usage: { used: 4, limit: 50 },
        }),
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.click(assistant.getByRole('button', { name: 'Quero marcar um exame' }));
    const log = within(await assistant.findByRole('list', { name: 'Conversa com o assistente' }));
    expect(await log.findByText('Claro.')).toBeVisible();
    expect(calls.filter(({ url }) => url.pathname === '/api/assistant/messages')).toHaveLength(1);
  });

  it('confirms a pending action and shows the result', async () => {
    let current = state({ messages: [reply('m1', 'Posso cancelar?', { cards: [confirmCard()] })] });
    const { calls } = serveAssistant(current, {
      '/api/assistant/state': () => ok(current),
      '/api/assistant/actions/act-1/confirm': () => {
        const result = reply('m2', '', {
          cards: [{ type: 'result', tone: 'success', title: 'Consulta cancelada' }],
        });
        current = state({
          messages: [reply('m1', 'Posso cancelar?', { cards: [confirmCard('confirmed')] }), result],
        });
        return ok({ messages: [result] });
      },
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    const card = within(assistant.getByRole('region', { name: 'Cancelar consulta' }));
    expect(card.getByText('Dra. Joana')).toBeVisible();
    expect(card.getByText('Aguardando confirmação')).toBeVisible();

    await userEvent.click(card.getByRole('button', { name: 'Confirmar' }));

    expect(await assistant.findByText('Consulta cancelada')).toBeVisible();
    expect(await card.findByText('Confirmado')).toBeVisible();
    expect(card.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
    expect(
      calls.some(
        ({ method, url }) => method === 'POST' && url.pathname === '/api/assistant/actions/act-1/confirm',
      ),
    ).toBe(true);
  });

  it('cancels a pending action', async () => {
    const result = reply('m2', '', { cards: [{ type: 'result', tone: 'info', title: 'Nada foi alterado' }] });
    let current = state({ messages: [reply('m1', 'Posso cancelar?', { cards: [confirmCard()] })] });
    const { calls } = serveAssistant(current, {
      '/api/assistant/state': () => ok(current),
      '/api/assistant/actions/act-1/cancel': () => {
        current = state({ messages: [reply('m1', 'Posso cancelar?', { cards: [confirmCard()] }), result] });
        return ok({ messages: [result] });
      },
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.click(assistant.getByRole('button', { name: 'Cancelar' }));
    expect(await assistant.findByText('Nada foi alterado')).toBeVisible();
    expect(calls.some(({ url }) => url.pathname === '/api/assistant/actions/act-1/cancel')).toBe(true);
  });

  it('navigates to the screen of a button', async () => {
    serveAssistant(
      state({
        messages: [
          reply('m1', 'Veja seus agendamentos.', {
            cards: [
              {
                type: 'buttons',
                buttons: [
                  { label: 'Abrir agendamentos', action: { type: 'navigate', screen: 'patient.bookings' } },
                ],
              },
            ],
          }),
        ],
      }),
    );
    const { router } = renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.click(assistant.getByRole('button', { name: 'Abrir agendamentos' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/paciente/agendamentos'));
  });

  it('downloads an exam result from a button', async () => {
    const createObjectURL = vi.fn(() => 'blob:result');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { calls } = serveAssistant(
      state({
        messages: [
          reply('m1', 'Seu laudo está pronto.', {
            cards: [
              {
                type: 'buttons',
                buttons: [
                  {
                    label: 'Baixar laudo',
                    action: { type: 'download', resource: 'exam-result', id: 'booking-123456789' },
                  },
                ],
              },
            ],
          }),
        ],
      }),
      { '/api/patient/exam-results/booking-123456789/pdf': () => ok({}) },
    );
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.click(assistant.getByRole('button', { name: 'Baixar laudo' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(calls.some(({ url }) => url.pathname === '/api/patient/exam-results/booking-123456789/pdf')).toBe(
      true,
    );
    click.mockRestore();
  });

  it('explains the daily limit and blocks the composer', async () => {
    serveAssistant(state({ usage: { used: 49, limit: 50 } }), {
      '/api/assistant/messages': () => apiError(429, 'ASSISTANT_DAILY_LIMIT'),
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    expect(assistant.getByText('Resta 1 mensagem hoje')).toBeVisible();
    await userEvent.type(assistant.getByRole('textbox', { name: 'Mensagem para o assistente' }), 'Oi{Enter}');
    expect(
      await assistant.findByText('Você usou todas as mensagens de hoje. O limite volta amanhã.'),
    ).toBeVisible();
    expect(assistant.getByRole('textbox', { name: 'Mensagem para o assistente' })).toBeDisabled();
    expect(assistant.queryByRole('list', { name: 'Conversa com o assistente' })).not.toBeInTheDocument();
  });

  it('gives the text back when the assistant is unavailable', async () => {
    serveAssistant(state(), { '/api/assistant/messages': () => apiError(503, 'ASSISTANT_UNAVAILABLE') });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    const input = assistant.getByRole('textbox', { name: 'Mensagem para o assistente' });
    await userEvent.type(input, 'Preciso de ajuda{Enter}');
    expect(
      await assistant.findByText('O assistente está indisponível agora. Tente de novo em alguns minutos.'),
    ).toBeVisible();
    expect(input).toHaveValue('Preciso de ajuda');
  });

  it('asks to wait when the previous answer is still running', async () => {
    serveAssistant(state(), { '/api/assistant/messages': () => apiError(409, 'ASSISTANT_BUSY') });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.type(assistant.getByRole('textbox', { name: 'Mensagem para o assistente' }), 'Oi{Enter}');
    expect(
      await assistant.findByText('Ainda estou respondendo a mensagem anterior. Aguarde um instante.'),
    ).toBeVisible();
  });

  it('starts a new conversation', async () => {
    let current = state({ messages: [question('m1', 'Oi'), reply('m2', 'Olá!')] });
    const { calls } = serveAssistant(current, {
      '/api/assistant/state': () => ok(current),
      '/api/assistant/conversation': () => {
        current = state();
        return ok();
      },
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    expect(assistant.getByText('Olá!')).toBeVisible();
    await userEvent.click(assistant.getByRole('button', { name: 'Nova conversa' }));
    await waitFor(() => expect(assistant.queryByText('Olá!')).not.toBeInTheDocument());
    const reset = calls.find(({ method }) => method === 'DELETE');
    expect(reset?.url.pathname).toBe('/api/assistant/conversation');
    expect(reset?.url.searchParams.get('role')).toBe('patient');
  });

  it('asks to wait when a new conversation is requested while an answer is still running', async () => {
    serveAssistant(state({ messages: [question('m1', 'Oi'), reply('m2', 'Olá!')] }), {
      '/api/assistant/conversation': () => apiError(409, 'ASSISTANT_BUSY'),
    });
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.click(assistant.getByRole('button', { name: 'Nova conversa' }));
    expect(
      await assistant.findByText('Ainda estou respondendo a mensagem anterior. Aguarde um instante.'),
    ).toBeVisible();
    expect(assistant.getByText('Olá!')).toBeVisible();
  });

  it('stays closed after visiting a screen with its own assistant', async () => {
    serveApi(['admin'], { '/api/assistant/state': () => ok(state()) });
    const { user } = renderApp('/admin');
    await openAssistant();

    await user.click(screen.getAllByRole('link', { name: 'Relatórios' })[0] as HTMLElement);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Assistente Saúde+' })).not.toBeInTheDocument(),
    );
    await user.click(screen.getAllByRole('link', { name: 'Painel' })[0] as HTMLElement);

    expect(
      await screen.findByRole('button', { name: 'Abrir o Assistente Saúde+' }, { timeout: 10_000 }),
    ).toBeVisible();
    expect(screen.queryByRole('dialog', { name: 'Assistente Saúde+' })).not.toBeInTheDocument();
  });

  it('closes with Escape and gives focus back to the launcher', async () => {
    serveAssistant(state());
    renderApp('/paciente/perfil');
    await openAssistant();
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Assistente Saúde+' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('button', { name: 'Abrir o Assistente Saúde+' })).toHaveFocus();
  });

  it('stays hidden without errors when the API has no assistant yet', async () => {
    const { calls } = serveAssistant(state(), {
      '/api/assistant/state': () => apiError(404, 'NOT_FOUND'),
    });
    renderApp('/paciente/perfil');
    await waitFor(() => expect(calls.some(({ url }) => url.pathname === '/api/assistant/state')).toBe(true), {
      timeout: 10_000,
    });
    expect(screen.queryByRole('button', { name: 'Abrir o Assistente Saúde+' })).not.toBeInTheDocument();
  });

  it('shows each message once when the conversation reloads while a reply is on the way', async () => {
    let current = state();
    const { calls, fetchMock } = serveAssistant(current, {
      '/api/assistant/state': () => ok(current),
      '/api/assistant/messages': () =>
        ok({ messages: [question('m1', 'Oi'), reply('m2', 'Olá!')], usage: { used: 4, limit: 50 } }),
    });
    const held = holdRequests(
      fetchMock,
      (path, method) => method === 'POST' && path === '/api/assistant/messages',
    );
    const { queryClient } = renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.type(assistant.getByRole('textbox', { name: 'Mensagem para o assistente' }), 'Oi{Enter}');
    await waitFor(() => expect(held).toHaveLength(1));

    current = state({ messages: [question('m1', 'Oi'), reply('m2', 'Olá!')] });
    const loads = calls.filter(({ url }) => url.pathname === '/api/assistant/state').length;
    await queryClient.invalidateQueries({ queryKey: queryKeys.assistant.all });
    expect(calls.filter(({ url }) => url.pathname === '/api/assistant/state').length).toBeGreaterThan(loads);
    held[0]?.release();

    const log = within(await assistant.findByRole('list', { name: 'Conversa com o assistente' }));
    await waitFor(() => expect(log.getAllByRole('listitem')).toHaveLength(2));
    expect(log.getAllByText('Olá!')).toHaveLength(1);
  });

  it('keeps the draft and sends nothing while a new conversation is starting', async () => {
    const { calls, fetchMock } = serveAssistant(
      state({ messages: [question('m1', 'Oi'), reply('m2', 'Olá!')] }),
      {
        '/api/assistant/conversation': () => ok(),
      },
    );
    const held = holdRequests(
      fetchMock,
      (path, method) => method === 'DELETE' && path === '/api/assistant/conversation',
    );
    renderApp('/paciente/perfil');
    const assistant = await openAssistant();
    await userEvent.click(assistant.getByRole('button', { name: 'Nova conversa' }));
    await waitFor(() => expect(held).toHaveLength(1));

    const input = assistant.getByRole('textbox', { name: 'Mensagem para o assistente' });
    await userEvent.type(input, 'Outra pergunta{Enter}');
    expect(input).toHaveValue('Outra pergunta');
    expect(calls.some(({ url }) => url.pathname === '/api/assistant/messages')).toBe(false);
    held[0]?.release();
  });
});
