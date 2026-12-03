import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { bookingUrl } from '@constants/areas';
import type { PatientBooking } from '@lib/api/models';
import { booking } from '@/test/patient-fixtures';
import { apiError, renderApp, serveApi, type MockResponse } from '@/test/render-app';

const PAST = '2026-11-18T13:00:00.000Z';

const completed = (id: string, overrides: Partial<PatientBooking> = {}) =>
  booking(id, {
    status: 'completed',
    startsAt: PAST,
    endsAt: '2026-11-18T13:30:00.000Z',
    canRate: true,
    rateUntil: '2026-12-18T13:30:00.000Z',
    ...overrides,
  });

const home = (pendingRatings: PatientBooking[]) => ({
  status: 200,
  body: {
    upcoming: [],
    counts: { upcoming: 0, past: 1 },
    pendingRatings,
    lastNotification: null,
    metrics: { bloodPressure: null, weight: null },
  },
});

const results = () => ({ status: 200, body: { items: [], page: 1, pageSize: 3, total: 0 } });

function serveHome(rate: (body: unknown) => MockResponse) {
  let pending = [completed('b1')];
  return serveApi(['patient'], {
    '/api/patient/home': () => home(pending),
    '/api/patient/exam-results': results,
    '/api/patient/bookings/b1/rating': (_method, body) => {
      const response = rate(body);
      if (response.status === 201) pending = [];
      return response;
    },
  });
}

const openSheet = async () => {
  const card = within(
    await screen.findByRole('region', { name: 'Como foi seu atendimento?' }, { timeout: 10_000 }),
  );
  await userEvent.click(await card.findByRole('button', { name: /Avaliar/ }));
  return within(await screen.findByRole('dialog', { name: 'Avaliar atendimento' }));
};

describe('visit ratings', { timeout: 15_000 }, () => {
  it('rates a pending visit from the home card with the keyboard and thanks the patient', async () => {
    const { calls } = serveHome((body) => ({
      status: 201,
      body: { ...(body as object), createdAt: '2026-11-20T12:00:00.000Z' },
    }));
    renderApp('/paciente');

    const sheet = await openSheet();
    await userEvent.click(sheet.getByRole('button', { name: 'Enviar avaliação' }));
    expect(await sheet.findByText('Escolha de 1 a 5 estrelas.')).toBeVisible();

    const first = sheet.getByRole('radio', { name: '1 estrela' });
    await userEvent.click(first);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(sheet.getByRole('radio', { name: '4 estrelas' })).toBeChecked();
    expect(sheet.getAllByText('Bom')[0]).toBeVisible();
    await userEvent.click(sheet.getByRole('checkbox', { name: 'Pontualidade' }));
    await userEvent.type(sheet.getByRole('textbox', { name: /Comentário/ }), '  Muito atenciosa.  ');
    await userEvent.click(sheet.getByRole('button', { name: 'Enviar avaliação' }));

    expect(await sheet.findByText('Obrigado pela avaliação!')).toBeVisible();
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      score: 4,
      tags: ['punctuality'],
      comment: 'Muito atenciosa.',
    });
    await userEvent.click(sheet.getByRole('button', { name: 'Pronto' }));
    const card = within(screen.getByRole('region', { name: 'Como foi seu atendimento?' }));
    expect(await card.findByText('Nenhum atendimento para avaliar')).toBeVisible();
    expect(card.queryByRole('button', { name: /Avaliar/ })).toBeNull();
  });

  it('shows the server reason when the visit can no longer be rated', async () => {
    serveHome(() => apiError(409, 'RATING_WINDOW_CLOSED', { score: 'O prazo para avaliar terminou.' }));
    renderApp('/paciente');

    const sheet = await openSheet();
    await userEvent.click(sheet.getByRole('radio', { name: '5 estrelas' }));
    await userEvent.click(sheet.getByRole('button', { name: 'Enviar avaliação' }));

    expect(await sheet.findByText('O prazo para avaliar terminou.')).toBeVisible();
    expect(sheet.queryByText('Obrigado pela avaliação!')).toBeNull();
  });

  it('shows the given rating in the booking detail', async () => {
    const rated = completed('b2', {
      canRate: false,
      rateUntil: null,
      rating: {
        score: 5,
        tags: ['clarity'],
        comment: 'Explicou tudo.',
        createdAt: '2026-11-19T12:00:00.000Z',
      },
    });
    serveApi(['patient'], {
      '/api/patient/bookings': () => ({
        status: 200,
        body: { items: [rated], page: 1, pageSize: 10, total: 1, counts: { upcoming: 0, past: 1 } },
      }),
    });
    renderApp(bookingUrl('b2', true));
    await userEvent.click(await screen.findByRole('tab', { name: 'Atendimento' }, { timeout: 10_000 }));

    const given = within(await screen.findByRole('region', { name: 'Sua avaliação' }, { timeout: 10_000 }));
    expect(given.getByRole('img', { name: 'Nota 5 de 5' })).toBeVisible();
    expect(given.getByText('Clareza')).toBeVisible();
    expect(given.getByText('Explicou tudo.')).toBeVisible();
  });

  it('shows the rating prompt for an exam opened by link outside the listed page', async () => {
    serveApi(['patient'], {
      '/api/patient/bookings': () => ({
        status: 200,
        body: { items: [], page: 1, pageSize: 10, total: 0, counts: { upcoming: 0, past: 0 } },
      }),
      '/api/appointments/b7': () => apiError(404, 'NOT_FOUND'),
      '/api/exam-bookings/b7': () => ({
        status: 200,
        body: {
          id: 'b7',
          status: 'completed',
          publicCode: 'EX-7F3K2Q',
          startsAt: PAST,
          endsAt: '2026-11-18T13:20:00.000Z',
          notes: null,
          examType: { id: 'e1', name: 'Ultrassom', kind: 'imaging' },
          unit: booking('b7').unit,
          hasResult: false,
          attendanceConfirmedAt: null,
          cancellation: null,
          createdAt: PAST,
          actions: booking('b7').actions,
          rating: null,
          canRate: true,
          rateUntil: '2026-12-18T13:20:00.000Z',
          events: [],
        },
      }),
    });
    renderApp(bookingUrl('b7', true));
    await userEvent.click(await screen.findByRole('tab', { name: 'Atendimento' }, { timeout: 10_000 }));

    const prompt = within(
      await screen.findByRole('region', { name: 'Como foi seu atendimento?' }, { timeout: 10_000 }),
    );
    expect(prompt.getByRole('button', { name: 'Avaliar atendimento' })).toBeVisible();
  });
});
