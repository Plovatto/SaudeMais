import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DESKTOP_QUERY } from '@hooks/useMediaQuery';
import { i18n } from '@lib/i18n';
import { todayInSaoPaulo } from '@lib/date';
import { examSlot } from '@/test/booking-flow';
import { stubMatchMedia } from '@/test/match-media';
import { actions, patientAppointment } from '@/test/patient-fixtures';
import { renderApp, serveApi, testUser } from '@/test/render-app';

const appointment = patientAppointment({
  status: 'pending',
  cancellation: null,
  patientActions: actions(),
  doctorActions: null,
});

function serve() {
  serveApi(
    ['patient'],
    {
      '/api/appointments/a1': () => ({ status: 200, body: appointment }),
      '/api/doctors/d1/availability': (_method, _body, url) => ({
        status: 200,
        body: {
          days:
            url.searchParams.get('from') === todayInSaoPaulo()
              ? [{ date: '2026-11-24', slots: [examSlot('2026-11-24T12:00:00.000Z')] }]
              : [],
        },
      }),
    },
    { ...testUser(['patient']), locale: 'en' },
  );
}

describe('reschedule in English', { timeout: 20_000 }, () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await i18n.changeLanguage('pt');
  });

  it('shows the locked booking, the time swap and the notice in English', async () => {
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    serve();
    renderApp('/paciente/consultas/a1/reagendar');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Reschedule' }, { timeout: 10_000 }),
    ).toBeVisible();
    const locked = await screen.findByRole('region', { name: 'Your booking' });
    expect(locked).toHaveTextContent("Can't change");
    expect(within(locked).getByText('Appointment')).toBeVisible();
    expect(screen.getByRole('region', { name: 'New date and time' })).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent(
      "The appointment stays pending the doctor's confirmation.",
    );
    expect(screen.getByText('Current')).toBeVisible();
    expect(screen.getByText('Choose another time')).toBeVisible();
  });
});
