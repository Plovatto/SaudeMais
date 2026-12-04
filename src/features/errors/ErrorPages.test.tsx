import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/render-app';
import { i18n, initI18n } from '@lib/i18n';
import { ConnectionErrorPage, UnexpectedErrorPage } from './ErrorPages';

describe('ConnectionErrorPage', () => {
  it('explains the problem and retries on request', async () => {
    const onRetry = vi.fn();
    render(<ConnectionErrorPage onRetry={onRetry} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Não foi possível conectar' })).toBeInTheDocument();
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('error pages in English', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('pt'));
  });

  it('explains the problem in English', async () => {
    await act(() => i18n.changeLanguage('en'));
    render(<UnexpectedErrorPage onRetry={vi.fn()} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText('Try again. If it keeps happening, come back later.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('links the error page home in the current language', async () => {
    await initI18n('en');
    renderApp('/en/nowhere');

    expect(await screen.findByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en/');
  });
});
