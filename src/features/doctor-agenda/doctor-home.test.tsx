import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@lib/i18n';
import { renderApp } from '@/test/render-app';

import {
  actions,
  appointment,
  confirmed,
  counts,
  FUTURE,
  home,
  HOME,
  LIST,
  openComplete,
  PAST,
  posts,
  serve,
  unrecorded,
} from '@/test/doctor-fixtures';

const NOW = '2030-01-10T12:42:00.000Z';
const EARLY = '2030-01-10T11:00:00.000Z';
const STARTED = '2030-01-10T12:00:00.000Z';
const AFTERNOON = '2030-01-10T17:00:00.000Z';
const TOMORROW = '2030-01-11T13:00:00.000Z';
const SERVER_ERROR = { status: 500, body: { code: 'INTERNAL_ERROR', message: 'x' } };

const patient = (id: string, fullName: string) => ({ id, fullName, phone: null });

const region = (name: string) => screen.findByRole('region', { name });

const settled = async (name: string) => {
  const card = await region(name);
  await waitFor(() => expect(card).toHaveAttribute('aria-busy', 'false'));
  return card;
};

type FetchMock = ReturnType<typeof serve>['fetchMock'];

const intercept = (
  fetchMock: FetchMock,
  matches: (url: string) => boolean,
  respond: () => Promise<Response>,
) => {
  const served = fetchMock.getMockImplementation();
  let active = true;
  fetchMock.mockImplementation((url, init) =>
    active && matches(url instanceof Request ? url.url : url.toString())
      ? respond()
      : (served?.(url, init) ?? Promise.reject(new Error('no api'))),
  );
  return () => {
    active = false;
  };
};

const serverError = () =>
  Promise.resolve(new Response(JSON.stringify(SERVER_ERROR.body), { status: SERVER_ERROR.status }));

const rows = (section: HTMLElement) => Array.from(section.querySelectorAll('li'), (item) => item.textContent);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('doctor home', { timeout: 15_000 }, () => {
  it('shows the next appointment, the shortcuts, both queues and the agenda of today', async () => {
    serve({
      homeData: home({
        pending: [appointment('a1', { startsAt: TOMORROW })],
        counts: { ...counts, pending: 5, awaiting: 1 },
      }),
      lists: {
        awaiting: [unrecorded('a2', { patient: patient('p2', 'Beatriz Neves') })],
        confirmed: [confirmed('a3', { patient: patient('p3', 'Carlos Pereira'), visitType: 'follow_up' })],
      },
    });
    renderApp('/medico');

    const next = await screen.findByRole('link', { name: /^Próxima consulta/ });
    expect(next).toHaveAttribute('href', '/medico/agenda?dia=2030-01-10&consulta=a3');
    expect(next).toHaveTextContent('Hoje · 10:00');
    expect(next).toHaveTextContent('Carlos Pereira · Retorno');
    expect(next).toHaveTextContent('em 18 min');

    const shortcuts = screen.getByRole('navigation', { name: 'Atalhos' });
    expect(within(shortcuts).getByRole('link', { name: /Abrir agenda/ })).toHaveAttribute(
      'href',
      '/medico/agenda',
    );
    expect(within(shortcuts).getByRole('link', { name: /Horários de atendimento/ })).toHaveAttribute(
      'href',
      '/medico/disponibilidade',
    );

    const awaiting = await settled('Registros pendentes');
    expect(within(awaiting).getByText('1 no total')).toBeInTheDocument();
    const record = within(awaiting).getByRole('link', { name: /^Beatriz Neves, ver detalhes/ });
    expect(record).toHaveTextContent('Rotina · Sex, 10/01 às 10:00');
    expect(record).toHaveAttribute(
      'href',
      '/medico/agenda?aba=consultas&situacao=aguardando-registro&pagina=1&consulta=a2',
    );
    expect(within(awaiting).getByRole('button', { name: /^Não compareceu: Beatriz Neves/ })).toBeVisible();
    expect(within(awaiting).getByRole('button', { name: /^Concluir: Beatriz Neves/ })).toBeVisible();
    expect(within(awaiting).queryByRole('link', { name: 'Ver todos' })).not.toBeInTheDocument();

    const requests = await region('Pedidos a confirmar');
    expect(within(requests).getByText('5 no total')).toBeInTheDocument();
    const request = within(requests).getByRole('link', { name: /^Andreia Soares, ver detalhes/ });
    expect(request).toHaveTextContent('Rotina · Sex, 11/01 às 10:00');
    expect(request).toHaveAttribute('href', '/medico/agenda?dia=2030-01-11&consulta=a1');
    expect(within(requests).getByRole('button', { name: /^Recusar: Andreia Soares/ })).toBeVisible();
    expect(within(requests).getByRole('button', { name: /^Confirmar: Andreia Soares/ })).toBeVisible();
    expect(within(requests).getByRole('link', { name: 'Ver todos' })).toHaveAttribute(
      'href',
      '/medico/agenda?aba=consultas&situacao=a-confirmar',
    );

    const today = await region('Agenda de hoje');
    expect(within(today).getByRole('link', { name: 'Ver tudo' })).toHaveAttribute('href', '/medico/agenda');
  });

  it('shows placeholders while the home and the agenda load', async () => {
    const { fetchMock } = serve({});
    intercept(
      fetchMock,
      (url) => url.includes('/api/doctor/'),
      () => new Promise<Response>(() => undefined),
    );
    renderApp('/medico');

    expect(await region('Pedidos a confirmar')).toHaveAttribute('aria-busy', 'true');
    expect(await region('Agenda de hoje')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('link', { name: /^Próxima consulta/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Tudo confirmado')).not.toBeInTheDocument();
    expect(screen.queryByText('Sem consultas hoje.')).not.toBeInTheDocument();
  });

  it('shows the empty states when nothing is booked or waiting', async () => {
    serve({});
    renderApp('/medico');

    expect(await screen.findByText('Nenhuma consulta confirmada por vir')).toBeVisible();
    expect(screen.getByText('Veja a agenda dos próximos dias.')).toBeVisible();
    expect(await screen.findByText('Tudo confirmado')).toBeVisible();
    expect(screen.getByText('Novos pedidos de consulta aparecem aqui.')).toBeVisible();
    expect(await screen.findByText('Sem consultas hoje.')).toBeVisible();
    expect(await screen.findByText('Nenhum registro pendente')).toBeVisible();
    expect(screen.getByText('Consultas atendidas que aguardam registro aparecem aqui.')).toBeVisible();
    expect(within(await region('Agenda de hoje')).getByText('0 consultas')).toBeVisible();
  });

  it('shows a next appointment of another day without the countdown', async () => {
    serve({ lists: { confirmed: [confirmed('a1', { startsAt: TOMORROW })] } });
    renderApp('/medico');

    const next = await screen.findByRole('link', { name: /^Próxima consulta/ });
    expect(next).toHaveTextContent('Sex, 11/01 · 10:00');
    expect(next).not.toHaveTextContent(/em \d/);
  });

  it('asks the next appointment and the agenda of today from the São Paulo day', async () => {
    const { calls } = serve({});
    renderApp('/medico');

    await screen.findByText('Sem consultas hoje.');
    const queries = calls
      .filter((call) => call.url.pathname === LIST)
      .map(({ url }) => Object.fromEntries(url.searchParams));
    expect(queries).toEqual(
      expect.arrayContaining([
        { tab: 'confirmed', page: '1', pageSize: '1', from: '2030-01-10' },
        { tab: 'all', page: '1', pageSize: '50', from: '2030-01-10', to: '2030-01-10' },
      ]),
    );
  });

  it('lists today in order and puts the now line between past and upcoming appointments', async () => {
    serve({
      lists: {
        history: [
          confirmed('h3', {
            status: 'cancelled',
            startsAt: AFTERNOON,
            patient: patient('p9', 'Vanessa Ramos'),
          }),
          unrecorded('h2', { startsAt: STARTED, patient: patient('p2', 'Beatriz Neves') }),
          confirmed('h1', {
            status: 'completed',
            startsAt: EARLY,
            patient: patient('p1', 'Lúcia Fernandes'),
          }),
          confirmed('h0', { status: 'completed', startsAt: PAST, patient: patient('p0', 'Otávio Mendes') }),
        ],
        confirmed: [
          confirmed('c1', { startsAt: FUTURE, patient: patient('p3', 'Carlos Pereira') }),
          confirmed('c2', { startsAt: TOMORROW, patient: patient('p4', 'Fernanda Rocha') }),
        ],
        pending: [appointment('r1', { startsAt: AFTERNOON, patient: patient('p5', 'Paulo Oliveira') })],
      },
    });
    renderApp('/medico');

    const today = await region('Agenda de hoje');
    await within(today).findByText('4 consultas');
    expect(rows(today)).toEqual([
      expect.stringMatching(/^.*Lúcia Fernandes08:00 · Rotina · Hospital CentralConcluída$/),
      expect.stringMatching(/Beatriz Neves09:00 · Rotina · Hospital CentralRegistro pendente$/),
      'Agora · 09:42',
      expect.stringMatching(/Carlos Pereira10:00 · Rotina · Hospital CentralConfirmado$/),
      expect.stringMatching(/Paulo Oliveira14:00 · Rotina · Hospital CentralA confirmar$/),
    ]);
  });

  it('puts the now line after the last appointment when the day is over', async () => {
    serve({
      lists: {
        history: [
          confirmed('h1', {
            status: 'completed',
            startsAt: EARLY,
            patient: patient('p1', 'Lúcia Fernandes'),
          }),
        ],
      },
    });
    renderApp('/medico');

    const today = await region('Agenda de hoje');
    await within(today).findByText('1 consulta');
    expect(rows(today)).toEqual([expect.stringMatching(/Lúcia Fernandes/), 'Agora · 09:42']);
  });

  it.each([
    ['the next appointment', /^Próxima consulta/],
    ['a row of today', /^Carlos Pereira/],
  ])('opens the agenda with %s selected', async (_origin, name) => {
    serve({
      lists: {
        confirmed: [
          confirmed('c1', {
            notes: 'Trazer o hemograma de outubro.',
            patient: patient('p3', 'Carlos Pereira'),
          }),
        ],
      },
    });
    const { user, router } = renderApp('/medico');

    await within(await region('Agenda de hoje')).findByText('1 consulta');
    await user.click(await screen.findByRole('link', { name }));

    const detail = within(await screen.findByRole('dialog', { name: 'Detalhes da consulta' }));
    expect(router.state.location.pathname).toBe('/medico/agenda');
    expect(router.state.location.search).toBe('?dia=2030-01-10&consulta=c1');
    expect(detail.getByText('Trazer o hemograma de outubro.')).toBeVisible();
    expect(detail.getByRole('button', { name: /^Cancelar consulta: Carlos Pereira/ })).toBeVisible();
  });

  it('opens a pending record older than the week view on its page of the list', async () => {
    serve({ lists: { awaiting: [unrecorded('a1')] }, totals: { awaiting: 15 } });
    const { user, router } = renderApp('/medico');

    const pending = await settled('Registros pendentes');
    await user.click(within(pending).getByRole('button', { name: 'Página 4' }));
    await waitFor(() =>
      expect(within(pending).getByRole('link', { name: /^Andreia Soares/ })).toHaveAttribute(
        'href',
        '/medico/agenda?aba=consultas&situacao=aguardando-registro&pagina=2&consulta=a1',
      ),
    );
    await user.click(within(pending).getByRole('link', { name: /^Andreia Soares/ }));

    const detail = within(await screen.findByRole('dialog', { name: 'Detalhes da consulta' }));
    expect(router.state.location.search).toContain('consulta=a1');
    expect(detail.getByRole('button', { name: /^Concluir: Andreia Soares/ })).toBeVisible();
  });

  it('opens a recent pending record on its day of the week view', async () => {
    serve({ lists: { awaiting: [unrecorded('a1', { startsAt: '2030-01-09T13:00:00.000Z' })] } });
    renderApp('/medico');

    const pending = await settled('Registros pendentes');
    expect(within(pending).getByRole('link', { name: /^Andreia Soares/ })).toHaveAttribute(
      'href',
      '/medico/agenda?dia=2030-01-09&consulta=a1',
    );
  });

  it('previews four requests with the link to the others', async () => {
    const pending = Array.from({ length: 5 }, (_, index) =>
      appointment(`r${index}`, { startsAt: TOMORROW, patient: patient(`pr${index}`, `Paciente ${index}`) }),
    );
    serve({ homeData: home({ pending, counts: { ...counts, pending: 5 } }) });
    renderApp('/medico');

    const requests = await region('Pedidos a confirmar');
    expect(await within(requests).findAllByRole('link', { name: /ver detalhes/ })).toHaveLength(4);
    expect(within(requests).getByRole('link', { name: 'Ver todos' })).toBeVisible();
  });

  it('keeps the nine appointments of today closest to now, with the total and the full agenda', async () => {
    serve({
      lists: {
        confirmed: Array.from({ length: 14 }, (_, index) =>
          confirmed(`c${index}`, {
            startsAt: `2030-01-10T${String(8 + index).padStart(2, '0')}:00:00.000Z`,
            patient: patient(`pc${index}`, `Paciente ${String(index).padStart(2, '0')}`),
          }),
        ),
      },
    });
    renderApp('/medico');

    const today = await region('Agenda de hoje');
    await within(today).findByText('14 consultas');
    const shown = rows(today).flatMap((row) => /Paciente \d{2}/.exec(row)?.[0] ?? []);
    expect(shown).toEqual(
      Array.from({ length: 9 }, (_, index) => `Paciente ${String(index + 1).padStart(2, '0')}`),
    );
    expect(within(today).getByRole('link', { name: 'Ver tudo' })).toHaveAttribute('href', '/medico/agenda');
  });

  it('shows the error of the home with a retry that loads it again', async () => {
    const { fetchMock } = serve({
      homeData: home({ pending: [appointment('a1')], counts: { ...counts, pending: 1 } }),
    });
    const recover = intercept(fetchMock, (url) => url.endsWith(HOME), serverError);
    const { user } = renderApp('/medico');

    const requests = await region('Pedidos a confirmar');
    const retry = await within(requests).findByRole('button', { name: 'Tentar de novo' });
    recover();
    await user.click(retry);

    expect(await within(requests).findByRole('link', { name: /^Andreia Soares/ })).toBeVisible();
  });

  it('shows the error of the agenda of today with a retry', async () => {
    const { fetchMock } = serve({});
    const recover = intercept(fetchMock, (url) => url.includes('tab=all'), serverError);
    const { user } = renderApp('/medico');

    const today = await region('Agenda de hoje');
    const retry = await within(today).findByRole('button', { name: 'Tentar de novo' });
    recover();
    await user.click(retry);

    expect(await within(today).findByText('Sem consultas hoje.')).toBeVisible();
  });

  it('confirms a request with the start time it showed', async () => {
    const data = home({
      pending: [appointment('a1', { startsAt: TOMORROW })],
      counts: { ...counts, pending: 1 },
    });
    const { calls } = serve({
      homeData: data,
      action: () => {
        data.pending = [];
        data.counts = counts;
        return { status: 200, body: {} };
      },
    });
    const { user } = renderApp('/medico');

    const requests = await region('Pedidos a confirmar');
    await user.click(await within(requests).findByRole('button', { name: /^Confirmar: Andreia Soares/ }));

    expect(await screen.findByText('Consulta confirmada.')).toBeVisible();
    expect(posts(calls)[0]?.url.pathname).toBe('/api/appointments/a1/confirm');
    expect(posts(calls)[0]?.body).toEqual({ startsAt: TOMORROW });
    expect(await within(requests).findByText('Tudo confirmado')).toBeVisible();
    await waitFor(() => expect(requests).toHaveFocus());
  });

  it('refuses a request with a required reason', async () => {
    const data = home({
      pending: [appointment('a1', { startsAt: TOMORROW })],
      counts: { ...counts, pending: 1 },
    });
    const { calls } = serve({ homeData: data, action: () => ({ status: 200, body: {} }) });
    const { user } = renderApp('/medico');

    const requests = await region('Pedidos a confirmar');
    await user.click(await within(requests).findByRole('button', { name: /^Recusar: Andreia Soares/ }));
    const dialog = within(screen.getByRole('dialog', { name: 'Recusar pedido?' }));
    await user.click(dialog.getByRole('button', { name: 'Recusar pedido' }));
    expect(await dialog.findByText('Informe o motivo do cancelamento.')).toBeVisible();
    expect(posts(calls)).toHaveLength(0);

    await user.type(dialog.getByRole('textbox', { name: /Motivo/ }), 'Agenda cheia');
    await user.click(dialog.getByRole('button', { name: 'Recusar pedido' }));

    expect(await screen.findByText('Pedido recusado.')).toBeVisible();
    expect(posts(calls)[0]?.url.pathname).toBe('/api/appointments/a1/cancel');
    expect(posts(calls)[0]?.body).toEqual({ startsAt: TOMORROW, reason: 'Agenda cheia' });
  });

  it('completes an awaiting appointment with the metrics dialog', async () => {
    const { calls } = serve({
      lists: { awaiting: [unrecorded('a1')] },
      action: () => ({ status: 200, body: {} }),
    });
    const { user } = renderApp('/medico');

    const awaiting = await settled('Registros pendentes');
    const dialog = await openComplete(user, within(awaiting));
    expect(dialog.getByRole('textbox', { name: 'Peso (kg)' })).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Concluir consulta' }));

    expect(await screen.findByText('Consulta concluída.')).toBeVisible();
    expect(posts(calls)[0]?.url.pathname).toBe('/api/appointments/a1/complete');
    expect(posts(calls)[0]?.body).toEqual({ startsAt: PAST });
  });

  it('asks before registering a no-show of an awaiting appointment', async () => {
    const { calls } = serve({
      lists: { awaiting: [unrecorded('a1')] },
      action: () => ({ status: 200, body: {} }),
    });
    const { user } = renderApp('/medico');

    const awaiting = await settled('Registros pendentes');
    await user.click(within(awaiting).getByRole('button', { name: /^Não compareceu/ }));
    expect(posts(calls)).toHaveLength(0);
    const dialog = screen.getByRole('dialog', { name: 'Registrar falta?' });
    await user.click(within(dialog).getByRole('button', { name: 'Registrar falta' }));

    expect(await screen.findByText('Falta registrada.')).toBeVisible();
    expect(posts(calls)[0]?.url.pathname).toBe('/api/appointments/a1/no-show');
    expect(posts(calls)[0]?.body).toEqual({ startsAt: PAST });
  });

  it('shows only the outcomes the API allows in the queues', async () => {
    serve({
      homeData: home({
        pending: [appointment('a1', { actions: actions({ canConfirm: true }) })],
        counts: { ...counts, pending: 1, awaiting: 1 },
      }),
      lists: { awaiting: [unrecorded('a2', { actions: actions({ canNoShow: true }) })] },
    });
    renderApp('/medico');

    const requests = await region('Pedidos a confirmar');
    expect(within(requests).queryByRole('button', { name: /^Recusar/ })).not.toBeInTheDocument();
    const awaiting = await settled('Registros pendentes');
    expect(within(awaiting).queryByRole('button', { name: /^Concluir/ })).not.toBeInTheDocument();
    expect(within(awaiting).getByRole('button', { name: /^Não compareceu/ })).toBeVisible();
  });

  it('pages the pending records in the card footer, four at a time', async () => {
    const { calls } = serve({
      lists: {
        awaiting: Array.from({ length: 4 }, (_, index) =>
          unrecorded(`p${index}`, { patient: patient(`pp${index}`, `Paciente ${index}`) }),
        ),
      },
      totals: { awaiting: 7 },
    });
    const { user } = renderApp('/medico');

    const pending = await settled('Registros pendentes');
    expect(within(pending).getByText('7 no total')).toBeInTheDocument();
    const pages = within(pending).getByRole('navigation', { name: 'Páginas dos registros pendentes' });
    await user.click(within(pages).getByRole('button', { name: 'Página 2' }));

    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.url.searchParams.get('tab') === 'awaiting' && call.url.searchParams.get('page') === '2',
        ),
      ).toBe(true),
    );
    expect(
      calls.find((call) => call.url.searchParams.get('tab') === 'awaiting')?.url.searchParams.get('pageSize'),
    ).toBe('4');
  });

  it('shows the last notification above the home', async () => {
    serve({
      homeData: home({
        lastNotification: {
          id: 'n1',
          type: 'appointment_cancelled_by_patient',
          params: { startsAt: FUTURE },
          bookingId: 'a1',
          readAt: null,
          createdAt: NOW,
        },
      }),
    });
    renderApp('/medico');

    const notice = await screen.findByRole('link', { name: /Consulta cancelada pelo paciente/ });
    expect(notice).toHaveAttribute('href', '/medico/agenda?aba=consultas&situacao=historico');
  });
});

describe('doctor home in English', { timeout: 15_000 }, () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('shows the next appointment, the shortcuts and the queues in English', async () => {
    serve({
      homeData: home({
        pending: [appointment('a1', { startsAt: TOMORROW })],
        counts: { ...counts, pending: 5, awaiting: 1 },
      }),
      lists: {
        awaiting: [unrecorded('a2', { patient: patient('p2', 'Beatriz Neves') })],
        confirmed: [confirmed('a3', { patient: patient('p3', 'Carlos Pereira'), visitType: 'follow_up' })],
      },
      locale: 'en',
    });
    renderApp('/medico');

    const next = await screen.findByRole('link', { name: /^Next appointment/ });
    expect(next).toHaveTextContent('Today · 10:00 AM');
    expect(next).toHaveTextContent('Carlos Pereira · Follow-up');
    expect(next).toHaveTextContent('in 18 min');

    const shortcuts = screen.getByRole('navigation', { name: 'Shortcuts' });
    expect(within(shortcuts).getByRole('link', { name: /Open agenda/ })).toBeVisible();
    expect(within(shortcuts).getByRole('link', { name: /Office hours/ })).toBeVisible();

    const awaiting = await region('Pending records');
    expect(within(awaiting).getByText('1 in total')).toBeInTheDocument();
    expect(within(awaiting).getByRole('link', { name: /^Beatriz Neves, view details/ })).toHaveTextContent(
      'Routine · Fri, 01/10 at 10:00 AM',
    );
    expect(within(awaiting).getByRole('button', { name: /^No-show: Beatriz Neves/ })).toBeVisible();
    expect(within(awaiting).getByRole('button', { name: /^Complete: Beatriz Neves/ })).toBeVisible();

    const requests = await region('Requests to confirm');
    expect(within(requests).getByText('5 in total')).toBeInTheDocument();
    expect(within(requests).getByRole('button', { name: /^Decline: Andreia Soares/ })).toBeVisible();
    expect(within(requests).getByRole('button', { name: /^Confirm: Andreia Soares/ })).toBeVisible();
    expect(within(requests).getByRole('link', { name: 'See all' })).toBeVisible();

    const today = await region("Today's agenda");
    expect(within(today).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/medico/agenda');
  });
});
