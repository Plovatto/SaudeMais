import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { unit } from '@/test/patient-fixtures';
import { renderApp, serveApi, signIn, testUser } from '@/test/render-app';
import type { ExamResult } from '@lib/api/models';
import { i18n } from '@lib/i18n';
import { refetchOnLanguageChange } from '@lib/query-client';

type Item = NonNullable<ExamResult['current']['items']>[number];

const item = (name: string, flag: Item['flag'], overrides: Partial<Item> = {}): Item => ({
  name,
  value: 10,
  unit: 'mg/dL',
  referenceRange: '5 to 9',
  flag,
  range: null,
  about: null,
  ...overrides,
});

const version = (overrides: Partial<ExamResult['current']> = {}): ExamResult['current'] => ({
  version: 2,
  status: 'amended',
  issuedAt: '2030-01-11T15:00:00.000Z',
  receivedAt: '2030-01-11T15:01:00.000Z',
  images: [],
  items: [
    item('Hemoglobina', 'normal', { range: { low: 5, high: 20 }, about: 'Proteína.' }),
    item('Leucócitos', 'low'),
    item('Glicose', 'high'),
    item('Potássio', 'critical'),
  ],
  report: null,
  ...overrides,
});

const result: ExamResult = {
  booking: {
    id: 'b1',
    publicCode: 'EX-7F3K2Q',
    examType: { id: 'e1', name: 'Hemograma', kind: 'lab' },
    unit: unit(),
    startsAt: '2030-01-10T13:00:00.000Z',
  },
  current: version(),
  previous: [version({ version: 1, status: 'final', items: null, report: 'Texto do laudo.' })],
};

beforeEach(async () => {
  await i18n.changeLanguage('en');
});

afterEach(async () => {
  await i18n.changeLanguage('pt');
});

describe('exam result in English', { timeout: 15_000 }, () => {
  it('labels the summary, the table, the flags and the previous versions in English', async () => {
    serveApi(
      ['patient'],
      { '/api/patient/exam-results/b1': () => ({ status: 200, body: result }) },
      {
        ...testUser(['patient']),
        locale: 'en',
      },
    );
    const { user } = renderApp('/paciente/exames/b1/resultado');

    const summary = await screen.findByRole('region', { name: 'Result summary' });
    expect(summary).toHaveTextContent('3 of 4 items outside the reference range');
    expect(summary).toHaveTextContent('Leucócitos low · Glicose high · Potássio critical');
    expect(within(summary).getByRole('img', { name: '1 normal, 1 low, 1 high, 1 critical' })).toBeVisible();

    expect(screen.getByRole('heading', { level: 2, name: 'Exam items' })).toBeVisible();
    expect(screen.getByText('Reference range')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getAllByText('Critical').length).toBeGreaterThan(0);
    expect(screen.getByRole('img', { name: 'Reference 5 to 9, normal value' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'What is Hemoglobina?' })).toBeVisible();
    expect(screen.getByText('Amended · version 2')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Download exam as PDF' })).toBeVisible();
    expect(screen.getByText(/The flags compare each result/)).toBeVisible();

    await user.click(screen.getByText('Previous versions (1)'));
    expect(screen.getByRole('heading', { name: 'Version 1' })).toBeVisible();
    expect(screen.getAllByText(/^Issued on /)).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Report' })).toBeVisible();
  });

  it('explains when the result does not exist', async () => {
    serveApi(
      ['patient'],
      {
        '/api/patient/exam-results/b1': () => ({ status: 404, body: { code: 'NOT_FOUND', message: 'x' } }),
      },
      { ...testUser(['patient']), locale: 'en' },
    );
    renderApp('/paciente/exames/b1/resultado');

    expect(await screen.findByText('Result not found')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to my bookings' })).toBeVisible();
  });
  it('refetches the free texts in the new language when the language changes', async () => {
    await i18n.changeLanguage('pt');
    const texts = {
      pt: { name: 'Hemoglobina', referenceRange: '12,0 a 16,0', about: 'Proteína que carrega o oxigênio.' },
      en: { name: 'Hemoglobin', referenceRange: '12.0 to 16.0', about: 'Protein that carries oxygen.' },
    };
    signIn(['patient'], (path, init) => {
      if (path !== '/api/patient/exam-results/b1') return undefined;
      const language = new Headers(init?.headers).get('Accept-Language') === 'en' ? 'en' : 'pt';
      const items = [item('', 'normal', { value: 13.8, range: { low: 12, high: 16 }, ...texts[language] })];
      return { status: 200, body: { ...result, current: version({ items }) } };
    });
    const { queryClient, user } = renderApp('/paciente/exames/b1/resultado');
    const stop = refetchOnLanguageChange(queryClient);

    expect(await screen.findByRole('img', { name: 'Referência de 12,0 a 16,0, valor normal' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'O que é Hemoglobina?' })).toBeVisible();

    await act(() => i18n.changeLanguage('en'));

    expect(await screen.findByRole('img', { name: 'Reference 12.0 to 16.0, normal value' })).toBeVisible();
    expect(screen.getByText('12.0')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'What is Hemoglobin?' }));
    expect(await screen.findByText('Protein that carries oxygen.')).toBeVisible();
    stop();
  });
});
