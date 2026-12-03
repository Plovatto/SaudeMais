import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PAST } from '@/test/doctor-fixtures';
import { actions, booking } from '@/test/patient-fixtures';
import { renderApp, serveApi, testUser } from '@/test/render-app';
import { i18n } from '@lib/i18n';

const LIST = '/api/patient/bookings';

const serve = () =>
  serveApi(
    ['patient'],
    {
      [LIST]: () => ({
        status: 200,
        body: {
          items: [
            booking('b1', { actions: actions({ lateCancellation: true }) }),
            booking('b2', {
              status: 'cancelled',
              startsAt: PAST,
              actions: actions({ canCancel: false, canReschedule: false }),
              cancellation: {
                byRole: 'patient',
                reason: 'Travelling',
                cancelledAt: PAST,
                late: true,
              },
            }),
          ],
          page: 1,
          pageSize: 10,
          total: 2,
          counts: { upcoming: 2, past: 0 },
        },
      }),
    },
    { ...testUser(['patient']), locale: 'en' },
  );

describe('patient bookings in English', { timeout: 15_000 }, () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('shows the list, the filter, the detail and the cancel dialog in English', async () => {
    serve();
    const { user } = renderApp('/paciente/agendamentos');

    expect(await screen.findByRole('heading', { level: 1, name: 'My bookings' })).toBeVisible();
    expect(screen.getByRole('tab', { name: /^Upcoming/ })).toBeVisible();
    expect(await screen.findByText('2 bookings')).toBeVisible();
    expect(await screen.findByText('Confirmed')).toBeVisible();
    expect(await screen.findByText('Cancelled')).toBeVisible();

    const type = screen.getByRole('button', { name: /^Type/ });
    expect(type).toHaveTextContent('Type: All');
    await user.click(type);
    const kinds = within(await screen.findByRole('listbox', { name: 'Type' }));
    expect(kinds.getByRole('option', { name: 'Appointments' })).toBeVisible();
    await user.click(kinds.getByRole('option', { name: 'Exams' }));
    expect(type).toHaveTextContent('Type: Exams');
    await user.click(await screen.findByRole('button', { name: 'Clear all filters' }));
    expect(type).toHaveTextContent('Type: All');
    await user.click(screen.getByRole('button', { name: /^Status/ }));
    const statuses = within(await screen.findByRole('listbox', { name: 'Status' }));
    expect(statuses.getByRole('option', { name: 'Pending' })).toBeVisible();
    await user.keyboard('{Escape}');

    await user.click(
      (await screen.findAllByRole('button', { name: /Dr\. João Silveira/ }))[1] as HTMLElement,
    );
    const cancelled = within(await screen.findByRole('dialog', { name: 'Booking details' }));
    expect(cancelled.getByText(/Cancelled by you on/)).toBeVisible();
    expect(cancelled.getByText(/Reason: Travelling/)).toBeVisible();
    expect(cancelled.getByText('Late cancellation')).toBeVisible();
    await user.click(cancelled.getByRole('button', { name: 'Close' }));

    await user.click(
      (await screen.findAllByRole('button', { name: /Dr\. João Silveira/ }))[0] as HTMLElement,
    );
    const detail = within(await screen.findByRole('dialog', { name: 'Booking details' }));
    expect(detail.getByText('Where')).toBeVisible();
    expect(detail.getByText('Before you go')).toBeVisible();
    expect(detail.getByText('2 reschedules left')).toBeVisible();
    await user.click(detail.getByRole('button', { name: 'Cancel' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Cancel the appointment?' }));
    expect(dialog.getByText(/within the minimum cancellation notice/)).toBeVisible();
    expect(dialog.getByLabelText('Reason (optional)')).toBeVisible();
    expect(dialog.getByRole('button', { name: 'Back' })).toBeVisible();
    expect(dialog.getByRole('button', { name: 'Cancel booking' })).toBeVisible();
  });
});
