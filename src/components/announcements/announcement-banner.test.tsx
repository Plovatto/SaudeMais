import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp, serveApi, testUser } from '@/test/render-app';

const PATH = '/api/announcements';

const visible = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  title: `Aviso ${id}`,
  body: 'O sistema ficará fora do ar no sábado.',
  severity: 'info',
  startsAt: '2026-11-15T12:00:00.000Z',
  endsAt: null,
  ...overrides,
});

const serve = (items: unknown[]) =>
  serveApi(['patient', 'doctor'], { [PATH]: () => ({ status: 200, body: { items } }) });

const announcementCalls = (calls: ReturnType<typeof serve>['calls']) =>
  calls.filter((call) => call.url.pathname === PATH).map((call) => call.url.searchParams.get('role'));

afterEach(() => {
  localStorage.clear();
});

describe('announcement banner', () => {
  it('shows the announcements of the open area with their importance', async () => {
    const { calls } = serve([visible('A', { severity: 'critical', title: 'Instabilidade' }), visible('B')]);
    renderApp('/medico');

    const region = within(await screen.findByRole('region', { name: 'Comunicados' }));
    expect(region.getByRole('article', { name: 'Crítico: Instabilidade' })).toBeInTheDocument();
    expect(region.getByRole('article', { name: 'Informativo: Aviso B' })).toHaveTextContent(
      'O sistema ficará fora do ar no sábado.',
    );
    expect(announcementCalls(calls)).toContain('doctor');
    expect(announcementCalls(calls)).not.toContain('patient');
  });

  it('remembers a dismissed announcement for this account', async () => {
    serve([visible('A'), visible('B')]);
    const { user } = renderApp('/paciente');

    await user.click(await screen.findByRole('button', { name: 'Dispensar o comunicado Aviso A' }));

    expect(screen.queryByRole('article', { name: /Aviso A/ })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: /Aviso B/ })).toBeInTheDocument();
    cleanup();

    serve([visible('A'), visible('B')]);
    renderApp('/paciente');
    expect(await screen.findByRole('article', { name: /Aviso B/ })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: /Aviso A/ })).not.toBeInTheDocument();
    expect(localStorage.getItem(`saudemais:v1:announcements-dismissed:${testUser().id}`)).toBe('["A"]');
  });

  it('still shows announcements when the storage is blocked', async () => {
    const blocked = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    serve([visible('A')]);
    renderApp('/paciente');

    expect(await screen.findByRole('article', { name: /Aviso A/ })).toBeInTheDocument();
    blocked.mockRestore();
  });
});
