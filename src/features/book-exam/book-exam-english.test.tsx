import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { todayInSaoPaulo } from '@lib/date';
import { dropdown, examSlot, pick } from '@/test/booking-flow';
import { renderApp, serveApi, testUser } from '@/test/render-app';

const examTypes = [
  {
    id: 'e1',
    code: 'hemograma',
    name: 'Hemograma',
    kind: 'lab',
    durationMin: 10,
    preparationNotes: null,
    isActive: true,
  },
];

const units = [
  {
    id: 'u1',
    name: 'Unidade Central',
    address: 'Rua das Flores, 123',
    phone: '+551133334444',
    isActive: true,
    hours: [],
  },
];

const days = [
  {
    date: '2026-11-23',
    slots: [examSlot('2026-11-23T11:00:00.000Z', 2), examSlot('2026-11-23T20:00:00.000Z', 5)],
  },
];

function serve() {
  serveApi(
    ['patient'],
    {
      '/api/exam-types': () => ({ status: 200, body: examTypes }),
      '/api/units': () => ({ status: 200, body: units }),
      '/api/exam-availability': (_method, _body, url) => ({
        status: 200,
        body: { days: url.searchParams.get('from') === todayInSaoPaulo() ? days : [] },
      }),
    },
    { ...testUser(['patient']), locale: 'en' },
  );
}

describe('book exam in English', { timeout: 20_000 }, () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  afterEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('shows the form, the preparation note, the periods and the validation in English', async () => {
    serve();
    const { user } = renderApp('/paciente/exames/novo');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Book an exam' }, { timeout: 10_000 }),
    ).toBeVisible();
    await waitFor(() => expect(dropdown('Exam')).toBeEnabled());
    expect(dropdown('Location')).toHaveTextContent('Choose the exam first');

    await pick(user, 'Exam', 'Hemograma');
    expect(
      await screen.findByText(/no special preparation\. Bring a photo ID and the doctor's exam order\./),
    ).toBeVisible();
    await waitFor(() => expect(dropdown('Location')).toBeEnabled());
    await pick(user, 'Location', 'Unidade Central');

    const calendar = await screen.findByRole('group', { name: 'Calendar' });
    const open = within(calendar)
      .getAllByRole('button')
      .find((day) => day.getAttribute('aria-pressed') === 'false');
    expect(open).toBeDefined();
    await user.click(open as HTMLElement);
    expect(await screen.findByRole('group', { name: 'Period' })).toBeVisible();
    expect(screen.getByRole('button', { name: /^Morning/ })).toBeVisible();
    expect(screen.getByText('2 open times')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(await screen.findByText('Choose the time.')).toBeVisible();
    expect(screen.getByText('Fill in all the information.')).toBeVisible();
  });
});
