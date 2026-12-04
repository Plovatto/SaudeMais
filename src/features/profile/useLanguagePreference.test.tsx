import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionQuery } from '@lib/auth/useSession';
import { currentLanguage, LANGUAGE_CHOICE_KEY, type Language } from '@lib/i18n';
import { createQueryClient } from '@lib/query-client';
import { holdRequests, mockFetch, requestBody, testUser } from '@/test/render-app';
import { useSelectLanguage, useSyncLanguagePreference } from './useLanguagePreference';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

const systemIs = (...languages: string[]) =>
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);

interface Account {
  locale: Language | null;
  localeChosen: boolean;
}

const sessionUser = (account: Partial<Account> = {}) => ({
  ...testUser(),
  passwordChangedAt: null,
  ...account,
});

function renderWithClient<Result>(account: Partial<Account>, hook: () => Result) {
  const queryClient = createQueryClient();
  queryClient.setQueryData(sessionQuery.queryKey, sessionUser(account));
  const fetchMock = mockFetch((path, init) =>
    path === '/api/me' && init?.method === 'PATCH'
      ? { status: 200, body: { ...sessionUser(account), ...(JSON.parse(init.body as string) as object) } }
      : undefined,
  );
  const held = holdRequests(fetchMock, (path, method) => path === '/api/me' && method === 'PATCH');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(hook, { wrapper });
  return { queryClient, fetchMock, held, result };
}

const renderSelect = (account: Partial<Account> = {}) => renderWithClient(account, () => useSelectLanguage());

const renderSync = (account: Partial<Account>) =>
  renderWithClient(account, () => {
    useSyncLanguagePreference(sessionUser(account));
  });

describe('useSelectLanguage', () => {
  it('saves quick switches one after another as the account choice, ending on the last one', async () => {
    const { queryClient, fetchMock, held, result } = renderSelect();

    act(() => {
      result.current('en');
      result.current('pt');
    });

    await waitFor(() => expect(held).toHaveLength(1));
    expect(requestBody(fetchMock, 0)).toEqual({ locale: 'en', localeChosen: true });
    held[0]?.release();

    await waitFor(() => expect(held).toHaveLength(2));
    expect(requestBody(fetchMock, 1)).toEqual({ locale: 'pt', localeChosen: true });
    held[1]?.release();

    await waitFor(() => expect(queryClient.isMutating()).toBe(0));
    expect(queryClient.getQueryData(sessionQuery.queryKey)?.locale).toBe('pt');
    expect(currentLanguage()).toBe('pt');
  });

  it('keeps the switch as the local choice', async () => {
    const { result } = renderSelect();

    act(() => result.current('en'));

    await waitFor(() => expect(currentLanguage()).toBe('en'));
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('en');
  });

  it('does not save again a language that is already the account choice', async () => {
    const { fetchMock, held, result } = renderSelect();

    act(() => result.current('pt'));
    await Promise.resolve();

    expect(held).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('saves a language that matches the account only because it was detected', async () => {
    const { fetchMock, held, result } = renderSelect({ locale: 'pt', localeChosen: false });

    act(() => result.current('pt'));

    await waitFor(() => expect(held).toHaveLength(1));
    expect(requestBody(fetchMock, 0)).toEqual({ locale: 'pt', localeChosen: true });
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('pt');
  });
});

describe('useSyncLanguagePreference', () => {
  it('applies the language the account chose and keeps it as the local choice', async () => {
    systemIs('pt-BR');
    const { fetchMock } = renderSync({ locale: 'en', localeChosen: true });

    await waitFor(() => expect(currentLanguage()).toBe('en'));
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('en');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('saves the system language when the account has not chosen one', async () => {
    systemIs('pt-BR');
    const { fetchMock, held } = renderSync({ locale: 'en', localeChosen: false });

    await waitFor(() => expect(held).toHaveLength(1));
    expect(requestBody(fetchMock, 0)).toEqual({ locale: 'pt', localeChosen: false });
    expect(currentLanguage()).toBe('pt');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });

  it('saves the system language when the account has no language yet', async () => {
    systemIs('en-US');
    const { fetchMock, held } = renderSync({ locale: null, localeChosen: false });

    await waitFor(() => expect(held).toHaveLength(1));
    expect(requestBody(fetchMock, 0)).toEqual({ locale: 'en', localeChosen: false });
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });

  it('leaves the account alone when the unchosen language already is the system language', async () => {
    systemIs('en-US');
    const { fetchMock, held } = renderSync({ locale: 'en', localeChosen: false });
    await Promise.resolve();

    expect(held).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });

  it('keeps the language chosen on this device before signing in as the account choice', async () => {
    systemIs('pt-BR');
    localStorage.setItem(LANGUAGE_CHOICE_KEY, 'en');
    const { fetchMock, held } = renderSync({ locale: 'pt', localeChosen: false });

    await waitFor(() => expect(held).toHaveLength(1));
    expect(requestBody(fetchMock, 0)).toEqual({ locale: 'en', localeChosen: true });
  });
});
