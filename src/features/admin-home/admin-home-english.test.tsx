import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@lib/i18n';
import { adminInsights, adminReport } from '@/test/admin-report';
import { renderApp, serveApi, testUser } from '@/test/render-app';

const englishAdmin = { ...testUser(['admin']), locale: 'en' as const };

const serve = () =>
  serveApi(
    ['admin'],
    {
      '/api/admin/home': () => ({
        status: 200,
        body: { patients: 1234, doctors: 61, appointmentsToday: 24 },
      }),
      '/api/admin/reports/insights': () => ({ status: 200, body: adminInsights() }),
      '/api/admin/reports': () => ({ status: 200, body: adminReport() }),
    },
    englishAdmin,
  );

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-15T15:00:00.000Z'));
  await act(() => i18n.changeLanguage('en'));
});

afterEach(async () => {
  vi.useRealTimers();
  await act(() => i18n.changeLanguage('pt'));
});

describe('admin panel in English', () => {
  it('shows the stats, charts and insights in English', async () => {
    serve();
    renderApp('/admin');

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Period' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '30 days' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'This month' })).toBeInTheDocument();

    const completed = within(await screen.findByRole('region', { name: 'Completed' }));
    expect(await completed.findByText('vs. previous 30 days')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Attendance' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Cancellations' })).toBeInTheDocument();
    const today = within(screen.getByRole('region', { name: 'Appointments today' }));
    expect(await today.findByText('1,234 patients and 61 doctors active')).toBeInTheDocument();

    expect(await screen.findByText('Booking volume')).toBeInTheDocument();
    expect(screen.getByText('Booking status')).toBeInTheDocument();
    expect(screen.getByText('Most requested specialties')).toBeInTheDocument();
    expect(screen.getByText('Most requested exams')).toBeInTheDocument();
    expect(await screen.findByText('Busiest times')).toBeInTheDocument();
    expect(screen.getByText('Booking lead time')).toBeInTheDocument();
    expect(screen.getByText('median lead time')).toBeInTheDocument();
    expect(screen.getByText('1 to 3 days')).toBeInTheDocument();
    expect(screen.getByText('Under 24 hours')).toBeInTheDocument();
  });
});
