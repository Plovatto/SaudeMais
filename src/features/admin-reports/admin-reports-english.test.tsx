import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '@lib/i18n';
import { adminInsights, adminReport } from '@/test/admin-report';
import { openTab, renderApp, serveApi, testUser } from '@/test/render-app';

const englishAdmin = { ...testUser(['admin']), locale: 'en' as const };

const serve = () =>
  serveApi(
    ['admin'],
    {
      '/api/admin/reports': () => ({ status: 200, body: adminReport() }),
      '/api/admin/reports/insights': () => ({ status: 200, body: adminInsights() }),
    },
    englishAdmin,
  );

const section = async (name: string) => within(await screen.findByRole('region', { name }));

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-15T15:00:00.000Z'));
  await act(() => i18n.changeLanguage('en'));
});

afterEach(async () => {
  vi.useRealTimers();
  await act(() => i18n.changeLanguage('pt'));
});

describe('admin reports in English', () => {
  it('shows the controls, summary, tables and insights in English', async () => {
    serve();
    renderApp('/admin/relatorios');

    expect(await screen.findByRole('heading', { level: 1, name: 'Reports' })).toBeInTheDocument();
    expect(screen.getByText('Choose the period, review it on screen, and export.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excel' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Last month' })).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Custom period' })).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toBeInTheDocument();
    expect(screen.getByLabelText('To')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();

    const summary = await section('Period summary');
    expect(await summary.findByRole('group', { name: 'Bookings' })).toBeInTheDocument();
    expect(summary.getByRole('group', { name: 'Completed' })).toBeInTheDocument();
    expect(summary.getByRole('group', { name: 'No-shows' })).toBeInTheDocument();
    expect(summary.getByRole('group', { name: 'Attendance' })).toHaveTextContent('% attendance');
    expect(await summary.findByRole('group', { name: 'New accounts' })).toHaveTextContent(
      'signed up in the period',
    );
    expect(summary.getByRole('group', { name: 'Reschedules' })).toHaveTextContent('across 6 bookings');

    const series = await section('Table: Bookings per day');
    expect(series.getByRole('columnheader', { name: 'Total' })).toBeInTheDocument();
    expect(series.getByRole('columnheader', { name: 'Open' })).toBeInTheDocument();
    expect(series.getByRole('columnheader', { name: 'Day' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Pages of bookings per day' })).toBeInTheDocument();

    const status = await section('Table: Bookings by status');
    expect(status.getByRole('columnheader', { name: 'Appointments' })).toBeInTheDocument();

    expect(await section('Table: Most requested specialties')).toBeTruthy();
    expect(await section('Table: Doctors with the most bookings')).toBeTruthy();
    expect(await section('Table: Bookings by unit')).toBeTruthy();
  });

  it('breaks the cancellations down by who cancelled', async () => {
    serve();
    const { user } = renderApp('/admin/relatorios');
    await section('Table: Bookings by status');

    await openTab(user, 'Cancellations by who cancelled');

    const table = await section('Table: Cancellations by who cancelled');
    expect(table.getByRole('rowheader', { name: 'Patient' })).toBeInTheDocument();
    expect(table.getByRole('rowheader', { name: 'Not confirmed' })).toBeInTheDocument();
    expect(screen.getByText('Late cancellations: 2 appointments and 1 exam.')).toBeInTheDocument();
  });
});
