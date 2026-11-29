import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { renderApp, serveApi, testUser } from '@/test/render-app';

beforeEach(async () => {
  await act(() => i18n.changeLanguage('en'));
  serveApi(
    ['patient'],
    { '/api/announcements': () => ({ status: 200, body: { items: [] } }) },
    { ...testUser(['patient']), locale: 'en' },
  );
});

afterEach(async () => {
  await act(() => i18n.changeLanguage('pt'));
});

async function navigation(name: string) {
  const [nav] = await screen.findAllByRole('navigation', { name });
  if (!nav) throw new Error(`${name} navigation not found`);
  return within(nav);
}

describe('role layout in English', { timeout: 15_000 }, () => {
  it('names the navigation, crumbs and document title in English', async () => {
    renderApp('/paciente/exames/1/resultado');

    const crumbs = await navigation('You are here');
    expect(crumbs.getByRole('link', { name: 'My bookings' })).toHaveAttribute(
      'href',
      '/paciente/agendamentos',
    );
    expect(crumbs.getByText('Exam result')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('complementary', { name: 'Side menu' })).toBeInTheDocument();
    const menu = await navigation('Menu');
    expect(menu.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/paciente');
    expect(menu.getByRole('link', { name: 'Book appointment' })).toBeInTheDocument();
    const account = await navigation('Account');
    expect(account.getByRole('link', { name: 'Notifications' })).toBeInTheDocument();
    expect(account.getByRole('link', { name: 'My profile' })).toBeInTheDocument();
    expect(screen.getByText('Patient area')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Exam result · Saúde+'));
  });
});
