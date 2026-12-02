import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { unit } from '@/test/patient-fixtures';
import { chartRoutes } from '@/test/patient-chart-fixtures';
import { renderApp, serveApi, testUser } from '@/test/render-app';
import type { ExamResult } from '@lib/api/models';
import { i18n } from '@lib/i18n';

const PATIENT = '0190c2a0-0000-7000-8000-0000000000aa';
const PATH = `/api/doctor/patients/${PATIENT}/exam-results`;
const PAGE = `/medico/pacientes/${PATIENT}/exames?vista=resultados`;

const result: ExamResult = {
  booking: {
    id: 'b1',
    publicCode: 'EX-b1',
    examType: { id: 't1', name: 'Hemograma', kind: 'lab' },
    unit: unit(),
    startsAt: '2026-11-10T11:00:00.000Z',
  },
  current: {
    version: 1,
    status: 'final',
    issuedAt: '2026-11-11T11:00:00.000Z',
    receivedAt: '2026-11-11T11:05:00.000Z',
    images: [],
    items: null,
    report: 'Texto do laudo.',
  },
  previous: [],
};

const serve = (status: number, body: unknown) =>
  serveApi(
    ['doctor'],
    { ...chartRoutes(), [PATH]: () => ({ status, body }) },
    { ...testUser(['doctor']), locale: 'en' },
  );

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

afterEach(async () => {
  await i18n.changeLanguage('pt');
});

describe('patient results in English', { timeout: 15_000 }, () => {
  it('lists the results with an English title and count', async () => {
    serve(200, { items: [result], page: 1, pageSize: 10, total: 1 });
    renderApp(PAGE);

    expect(await screen.findByText('1 result')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Tests' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows the empty state', async () => {
    serve(200, { items: [], page: 1, pageSize: 10, total: 0 });
    renderApp(PAGE);

    expect(await screen.findByText('No exam results')).toBeVisible();
    expect(screen.getByText(/once the lab sends them/)).toBeVisible();
  });

  it('explains why the results are restricted', async () => {
    serve(403, { code: 'FORBIDDEN_NO_LINK', message: 'x' });
    renderApp(PAGE);

    expect(await screen.findByText('Results restricted')).toBeVisible();
    expect(screen.getByText(/The stage of each exam is still shown under All\./)).toBeVisible();
  });
});
