import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { booking } from '@/test/patient-fixtures';
import { renderApp, serveApi, testUser } from '@/test/render-app';
import { i18n } from '@lib/i18n';

const FUTURE = '2030-07-19T18:30:00.000Z';

const empty = { items: [], page: 1, pageSize: 3, total: 0 };

const serve = (home: object, results: object = empty) =>
  serveApi(
    ['patient'],
    {
      '/api/patient/home': () => ({ status: 200, body: home }),
      '/api/patient/exam-results': () => ({ status: 200, body: results }),
    },
    { ...testUser(['patient']), locale: 'en' },
  );

const home = (upcoming: ReturnType<typeof booking>[], metrics: object) => ({
  upcoming,
  counts: { upcoming: upcoming.length, past: 0 },
  pendingRatings: [],
  lastNotification: null,
  metrics,
});

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

afterEach(async () => {
  await i18n.changeLanguage('pt');
});

describe('patient home in English', { timeout: 15_000 }, () => {
  it('labels the empty home sections in English', async () => {
    serve(home([], { bloodPressure: null, weight: null }));
    renderApp('/paciente');

    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(await screen.findByText('No confirmed bookings')).toBeVisible();
    expect(screen.getByText('Book an appointment or an exam.')).toBeVisible();
    expect(screen.getByRole('link', { name: /Book an appointment/ })).toBeVisible();
    expect(screen.getByRole('link', { name: /Book an exam/ })).toBeVisible();

    const later = await screen.findByRole('region', { name: 'After that' });
    expect(await within(later).findByText('Nothing else scheduled.')).toBeVisible();

    const health = screen.getByRole('region', { name: 'My health' });
    expect(within(health).getByText('Blood pressure')).toBeVisible();
    expect(within(health).getByText('Weight')).toBeVisible();
    expect(await within(health).findByText(/Values show up here/)).toBeVisible();

    const recent = screen.getByRole('region', { name: 'Recent results' });
    expect(await within(recent).findByText('Results show up here once they are ready.')).toBeVisible();
  });

  it('counts pending requests and summarizes recent results in English', async () => {
    const pending = [1, 2].map((index) =>
      booking(`p${index}`, { status: 'pending', startsAt: FUTURE, endsAt: '2030-07-19T19:00:00.000Z' }),
    );
    const result = (id: string, outOfRange: number | null) => ({
      bookingId: id,
      examType: { id: `t-${id}`, name: `Exame ${id}`, kind: 'lab' },
      startsAt: '2026-11-04T11:00:00.000Z',
      issuedAt: '2026-11-06T19:20:00.000Z',
      amended: false,
      summary: outOfRange === null ? null : { outOfRange },
    });
    serve(home(pending, { bloodPressure: null, weight: null }), {
      items: [result('r1', 1), result('r2', 3), result('r3', 0), result('r4', null)],
      page: 1,
      pageSize: 3,
      total: 4,
    });
    renderApp('/paciente');

    expect(await screen.findByText('2 requests awaiting confirmation')).toBeVisible();
    const recent = screen.getByRole('region', { name: 'Recent results' });
    expect(await within(recent).findByText(/1 item outside the reference range/)).toBeVisible();
    expect(within(recent).getByText(/3 items outside the reference range/)).toBeVisible();
    expect(within(recent).getByText(/within the reference range$/)).toBeVisible();
    expect(within(recent).getByText(/report available/)).toBeVisible();
  });
});
