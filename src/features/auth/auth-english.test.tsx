import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Role } from '@constants/areas';
import { i18n } from '@lib/i18n';
import { mockApi, renderApp, serveApi, testUser } from '@/test/render-app';

beforeEach(async () => {
  await act(() => i18n.changeLanguage('en'));
});

afterEach(async () => {
  await act(() => i18n.changeLanguage('pt'));
});

const englishUser = (roles: Role[]) => ({ ...testUser(roles), locale: 'en' as const });

describe('auth screens in English', () => {
  it('shows the login screen, example accounts and document title in English', async () => {
    renderApp('/en/login');

    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByText('Your health and your schedule, all in one place.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('placeholder', 'you@email.com');
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Remember me')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/en/sign-up');
    const examples = within(screen.getByRole('region', { name: 'Example accounts' })).getAllByRole('button');
    expect(examples[0]).toHaveTextContent('Full account');
    expect(examples[0]).toHaveTextContent('Patient, doctor, and administrator');
    await waitFor(() => expect(document.title).toBe('Sign in · Saúde+'));
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://saudemais.plovatto.dev/en/login',
    );
  });

  it('validates the login fields with English messages', async () => {
    const fetchMock = mockApi();
    const { user } = renderApp('/en/login');

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the sign-up form with the terms links and password rules in English', async () => {
    const { user } = renderApp('/en/sign-up');

    expect(await screen.findByRole('heading', { level: 1, name: 'Create account' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^terms of use.*opens in a new tab/ })).toHaveAttribute(
      'href',
      '/en/terms',
    );
    expect(screen.getByRole('link', { name: /^privacy policy.*opens in a new tab/ })).toHaveAttribute(
      'href',
      '/en/privacy',
    );
    expect(screen.getByText('At least 8 characters.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByText('Enter your full name (2 to 120 characters).')).toBeInTheDocument();
    expect(screen.getByText('You must accept the terms of use and the privacy policy.')).toBeInTheDocument();
  });

  it('shows the forgot password screen in English', async () => {
    const { router } = renderApp('/esqueci-senha');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Forgot your password?' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/forgot-password');
    expect(screen.getByRole('button', { name: 'Send link' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/en/login');
  });

  it('explains an invalid reset link in English', async () => {
    renderApp('/redefinir-senha');

    expect(await screen.findByText(/This link is invalid or has expired/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/en/forgot-password',
    );
  });

  it('explains a missing confirmation token in English', async () => {
    renderApp('/confirmar-email');

    expect(await screen.findByRole('heading', { level: 1, name: 'Confirm email' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create account again' })).toHaveAttribute('href', '/en/sign-up');
  });

  it('lists the profiles to choose in English', async () => {
    serveApi(['admin', 'patient'], {}, englishUser(['admin', 'patient']));
    renderApp('/perfis');

    expect(await screen.findByRole('heading', { level: 1, name: 'Choose your profile' })).toBeInTheDocument();
    expect(screen.getByText('Hi, Ana! Your account has 2 profiles.')).toBeInTheDocument();
    const profiles = within(screen.getByRole('list', { name: 'Account profiles' }));
    expect(profiles.getByText('Patient')).toBeInTheDocument();
    expect(profiles.getByText('Administrator')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in with another account' })).toBeInTheDocument();
  });
});

describe('legal pages in English', () => {
  it('shows the terms of use with the notice that the Portuguese version prevails', async () => {
    renderApp('/en/terms');

    expect(await screen.findByRole('heading', { level: 1, name: 'Terms of use' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'About Saúde+' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      'This is a translation of the Portuguese version, which prevails in case of any divergence.',
    );
  });

  it('shows the privacy policy in English', async () => {
    renderApp('/en/privacy');

    expect(await screen.findByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Data we collect' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Your rights' })).toBeInTheDocument();
  });

  it('hides the translation notice in Portuguese', async () => {
    await act(() => i18n.changeLanguage('pt'));
    renderApp('/termos');

    expect(await screen.findByRole('heading', { level: 1, name: 'Termos de uso' })).toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });
});
