import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { dropdown, pick, slot } from '@/test/booking-flow';
import { unit } from '@/test/patient-fixtures';
import { renderApp, serveApi, testUser } from '@/test/render-app';

const specialties = [
  { id: 's1', name: 'Cardiologia', council: 'CRM', appointmentDurationMin: 30, isActive: true },
];

const doctors = [
  {
    id: 'd1',
    fullName: 'Carlos Mendes',
    specialty: { id: 's1', name: 'Cardiologia', council: 'CRM' },
    specialties: [{ id: 's1', name: 'Cardiologia', council: 'CRM', rqe: '4521' }],
    unit: unit(),
    registry: { number: '123456', uf: 'SP' },
    seenBefore: false,
  },
];

function serve() {
  serveApi(
    ['patient'],
    {
      '/api/specialties': () => ({ status: 200, body: specialties }),
      '/api/doctors': (_method, _body, url) => {
        const search = url.searchParams.get('search')?.toLowerCase() ?? '';
        const items = doctors.filter((item) => item.fullName.toLowerCase().includes(search));
        return { status: 200, body: { items, page: 1, pageSize: 50, total: items.length } };
      },
      '/api/doctors/d1/availability': () => ({
        status: 200,
        body: { days: [{ date: '2026-11-23', slots: [slot('2026-11-23T11:00:00.000Z')] }] },
      }),
    },
    { ...testUser(['patient']), locale: 'en' },
  );
}

describe('book appointment in English', { timeout: 20_000 }, () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('shows the form, the doctor list, the visit types and the validation in English', async () => {
    serve();
    const { user } = renderApp('/paciente/consultas/nova');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Book an appointment' }, { timeout: 10_000 }),
    ).toBeVisible();
    await screen.findByRole('radio', { name: /Carlos Mendes/ }, { timeout: 10_000 });
    await waitFor(() => expect(dropdown('Specialty')).toBeEnabled());
    expect(screen.getByText('1 available')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(await screen.findByText('Choose the doctor.')).toBeVisible();
    expect(screen.getByText('Choose the visit type.')).toBeVisible();
    expect(screen.getByText('Fill in all the information.')).toBeVisible();

    await user.type(screen.getByRole('searchbox', { name: 'Search doctors' }), 'zzz');
    expect(await screen.findByText('No doctors found for "zzz".')).toBeVisible();

    await pick(user, 'Visit type', 'Routine');
    expect(dropdown('Visit type')).toHaveTextContent('Routine');
  });
});
