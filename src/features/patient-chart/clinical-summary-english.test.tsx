import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { patientHealth } from '@/test/clinical-fixtures';
import { CHART_PATIENT, chartRoutes } from '@/test/patient-chart-fixtures';
import { renderApp, serveApi, testUser } from '@/test/render-app';
import { i18n } from '@lib/i18n';

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

afterEach(async () => {
  await i18n.changeLanguage('pt');
});

describe('clinical lists in English', { timeout: 20_000 }, () => {
  it('shows the doctor summary with English labels and the official ICD name', async () => {
    serveApi(['doctor'], chartRoutes(), { ...testUser(['doctor']), locale: 'en' });
    renderApp(`/medico/pacientes/${CHART_PATIENT}`);

    const banner = await screen.findByRole('region', { name: 'Patient allergies' });
    expect(await within(banner).findByText('Dipirona · severe')).toBeVisible();
    const problems = await screen.findByRole('region', { name: 'Active problems' });
    expect(within(problems).getByText('ICD I10 · Since 03/10/2025')).toBeVisible();
    expect(within(problems).getByText('Hipertensão essencial (primária)')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Summary' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows my health in English', async () => {
    serveApi(
      ['patient'],
      { '/api/patient/health': () => ({ status: 200, body: patientHealth() }) },
      {
        ...testUser(['patient']),
        locale: 'en',
      },
    );
    renderApp('/paciente/saude');

    expect(await screen.findByRole('heading', { level: 1, name: 'My health' })).toBeVisible();
    expect(
      within(await screen.findByRole('region', { name: 'Allergies' })).getByText('Reported by patient'),
    ).toBeVisible();
  });
});
