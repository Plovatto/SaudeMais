import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { apiError, mockFetch, renderApp, requestBody, type MockResponse } from '@/test/render-app';

const LINK_TOKEN = 'd'.repeat(43);
const PREVIEW = '/api/attendance/preview';
const CONFIRM = '/api/attendance/confirm';
const CANCEL = '/api/attendance/cancel';

const preview = (overrides: Record<string, unknown> = {}) => ({
  kind: 'appointment',
  startsAt: '2030-01-10T13:00:00.000Z',
  endsAt: '2030-01-10T13:30:00.000Z',
  doctor: { fullName: 'Dr. João Silveira', specialty: 'Cardiologia' },
  examType: null,
  unit: { name: 'Hospital Central', address: 'Rua das Flores, 123' },
  attendanceConfirmedAt: null,
  lateCancellation: false,
  ...overrides,
});

function serve(routes: Record<string, MockResponse[]>) {
  const paths: string[] = [];
  const fetchMock = mockFetch((path) => {
    paths.push(path);
    return routes[path]?.shift();
  });
  const callsTo = (path: string) => paths.flatMap((called, call) => (called === path ? [call] : []));
  return { fetchMock, callsTo };
}

const open = (hash = `#token=${LINK_TOKEN}`) => renderApp(`/presenca${hash}`);

describe('attendance page', () => {
  it('shows the booking without changing anything and removes the token from the address', async () => {
    const { fetchMock, callsTo } = serve({ [PREVIEW]: [{ status: 200, body: preview() }] });
    const { router } = open();

    const summary = await screen.findByRole('region', { name: 'Resumo do agendamento' });
    expect(within(summary).getByText('Dr. João Silveira')).toBeInTheDocument();
    expect(within(summary).getByText('Hospital Central')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Você vai comparecer?' })).toBeInTheDocument();
    expect(requestBody(fetchMock, callsTo(PREVIEW)[0])).toEqual({ token: LINK_TOKEN });
    expect(callsTo(CONFIRM)).toHaveLength(0);
    await waitFor(() => expect(router.state.location.hash).toBe(''));
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toMatch(/noindex/);
  });

  it('confirms attendance and shows the confirmation', async () => {
    const user = userEvent.setup();
    const { callsTo } = serve({
      [PREVIEW]: [{ status: 200, body: preview() }],
      [CONFIRM]: [{ status: 200, body: preview({ attendanceConfirmedAt: '2030-01-09T12:00:00.000Z' }) }],
    });
    open();

    await user.click(await screen.findByRole('button', { name: 'Confirmar presença' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'Presença confirmada' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByRole('img', { name: 'Presença confirmada' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar presença' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Não vou poder ir' })).toBeInTheDocument();
    expect(callsTo(CONFIRM)).toHaveLength(1);
  });

  it('cancels with an optional reason after warning about a late cancellation', async () => {
    const user = userEvent.setup();
    const { fetchMock, callsTo } = serve({
      [PREVIEW]: [{ status: 200, body: preview({ lateCancellation: true }) }],
      [CANCEL]: [{ status: 204 }],
    });
    open();

    await user.click(await screen.findByRole('button', { name: 'Não vou poder ir' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancelar agendamento' });
    expect(within(dialog).getByText(/cancelamento fica registrado como tardio/)).toBeInTheDocument();
    await user.type(within(dialog).getByRole('textbox'), 'Imprevisto.');
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar agendamento' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Agendamento cancelado' }),
    ).toBeInTheDocument();
    expect(requestBody(fetchMock, callsTo(CANCEL)[0])).toEqual({ token: LINK_TOKEN, reason: 'Imprevisto.' });
    expect(screen.queryByRole('button', { name: 'Não vou poder ir' })).not.toBeInTheDocument();
  });

  it('opens the cancellation right away from the "I can\'t go" link', async () => {
    serve({ [PREVIEW]: [{ status: 200, body: preview() }] });
    open(`#token=${LINK_TOKEN}&action=cancel`);

    expect(await screen.findByRole('dialog', { name: 'Cancelar agendamento' })).toBeInTheDocument();
  });

  it('explains an expired link and points to the login', async () => {
    serve({ [PREVIEW]: [apiError(409, 'ATTENDANCE_LINK_EXPIRED')] });
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Link vencido' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar no Saúde+' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('region', { name: 'Resumo do agendamento' })).not.toBeInTheDocument();
  });

  it.each([
    ['without a token', ''],
    ['with a malformed token', '#token=curto'],
  ])('calls the link invalid when opened %s, without calling the API', async (_case, hash) => {
    const { callsTo } = serve({});
    open(hash);

    expect(await screen.findByRole('heading', { level: 1, name: 'Link inválido' })).toBeInTheDocument();
    expect(callsTo(PREVIEW)).toHaveLength(0);
  });

  it('lets the person try again after a temporary failure', async () => {
    const user = userEvent.setup();
    serve({ [PREVIEW]: [apiError(429, 'TOO_MANY_REQUESTS'), { status: 200, body: preview() }] });
    open();

    await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Você vai comparecer?' }),
    ).toBeInTheDocument();
  });
});
