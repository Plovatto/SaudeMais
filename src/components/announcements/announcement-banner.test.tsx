import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@lib/i18n';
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

const serve = (items: unknown[], locale: 'pt' | 'en' = 'pt') =>
  serveApi(
    ['patient', 'doctor'],
    { [PATH]: () => ({ status: 200, body: { items } }) },
    {
      ...testUser(['patient', 'doctor']),
      locale,
    },
  );

const announcementCalls = (calls: ReturnType<typeof serve>['calls']) =>
  calls.filter((call) => call.url.pathname === PATH).map((call) => call.url.searchParams.get('role'));

const liveRegion = () => {
  const region = document.querySelector<HTMLElement>('[aria-live][aria-atomic="true"][data-announcements]');
  if (!region) throw new Error('Live region not found');
  return region;
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('announcement banner', { timeout: 15_000 }, () => {
  it('shows one announcement at a time, the most severe first, and pages through the rest', async () => {
    const { calls } = serve([
      visible('B'),
      visible('W', { severity: 'warning', title: 'Manutenção' }),
      visible('A', { severity: 'critical', title: 'Instabilidade' }),
    ]);
    const { user } = renderApp('/medico');

    const region = within(await screen.findByRole('region', { name: 'Comunicados' }));
    expect(region.getAllByRole('article')).toHaveLength(1);
    expect(region.getByRole('article', { name: 'Crítico: Instabilidade' })).toBeInTheDocument();
    const live = liveRegion();
    expect(live).toHaveAttribute('aria-live', 'assertive');
    expect(live).toHaveTextContent('Crítico: Instabilidade. O sistema ficará fora do ar no sábado.');
    expect(within(live).queryByRole('button')).not.toBeInTheDocument();
    expect(
      region.getByRole('article', { name: 'Crítico: Instabilidade' }).closest('[aria-live], [role]'),
    ).toBeNull();
    expect(region.getByText('1 de 3')).toBeInTheDocument();

    await user.click(region.getByRole('button', { name: 'Próximo comunicado' }));
    expect(region.getByRole('article', { name: 'Atenção: Manutenção' })).toBeInTheDocument();
    expect(liveRegion()).toBe(live);
    expect(live).toHaveAttribute('aria-live', 'polite');
    expect(live).toHaveTextContent('Atenção: Manutenção.');
    await user.click(region.getByRole('button', { name: 'Próximo comunicado' }));

    expect(region.getByRole('article', { name: 'Informativo: Aviso B' })).toHaveTextContent(
      'O sistema ficará fora do ar no sábado.',
    );
    expect(region.getByText('3 de 3')).toBeInTheDocument();
    expect(document.activeElement).toBe(region.getByRole('button', { name: 'Próximo comunicado' }));
    await user.click(region.getByRole('button', { name: 'Próximo comunicado' }));
    expect(region.getByText('1 de 3')).toBeInTheDocument();
    await user.click(region.getByRole('button', { name: 'Comunicado anterior' }));
    expect(region.getByText('3 de 3')).toBeInTheDocument();
    expect(announcementCalls(calls)).toContain('doctor');
    expect(announcementCalls(calls)).not.toContain('patient');
  });

  it('hides the pager when there is a single announcement', async () => {
    serve([visible('A')]);
    renderApp('/paciente');

    expect(await screen.findByRole('article', { name: /Aviso A/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Próximo comunicado' })).not.toBeInTheDocument();
  });

  it('remembers a dismissed announcement for this account', async () => {
    serve([visible('A'), visible('B')]);
    const { user } = renderApp('/paciente');

    await user.click(await screen.findByRole('button', { name: 'Dispensar o comunicado Aviso A' }));

    expect(screen.queryByRole('article', { name: /Aviso A/ })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: /Aviso B/ })).toBeInTheDocument();
    expect(screen.queryByText(/de 2/)).not.toBeInTheDocument();
    cleanup();

    serve([visible('A'), visible('B')]);
    renderApp('/paciente');
    expect(await screen.findByRole('article', { name: /Aviso B/ })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: /Aviso A/ })).not.toBeInTheDocument();
    expect(localStorage.getItem(`saudemais:v1:announcements-dismissed:${testUser().id}`)).toBe('["A"]');
  });

  it('keeps the focus on the dismiss button and hands it to the page after the last one', async () => {
    serve([visible('A'), visible('B')]);
    const { user } = renderApp('/paciente');

    await user.click(await screen.findByRole('button', { name: 'Dispensar o comunicado Aviso A' }));
    expect(screen.getByRole('button', { name: 'Dispensar o comunicado Aviso B' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Dispensar o comunicado Aviso B' }));
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('still shows announcements when the storage is blocked', async () => {
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    serve([visible('A')]);
    renderApp('/paciente');

    expect(await screen.findByRole('article', { name: /Aviso A/ })).toBeInTheDocument();
  });
});

describe('announcement banner in English', { timeout: 15_000 }, () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('labels the banner, severity, pager and dismiss button in English', async () => {
    serve([visible('B'), visible('A', { severity: 'critical', title: 'Outage' })], 'en');
    renderApp('/medico');

    const region = within(await screen.findByRole('region', { name: 'Announcements' }));
    expect(region.getByRole('article', { name: 'Critical: Outage' })).toBeInTheDocument();
    expect(region.getByText('1 of 2')).toBeInTheDocument();
    expect(region.getByRole('button', { name: 'Next announcement' })).toBeInTheDocument();
    expect(region.getByRole('button', { name: 'Previous announcement' })).toBeInTheDocument();
    expect(region.getByRole('button', { name: 'Dismiss the announcement Outage' })).toBeInTheDocument();
  });
});
