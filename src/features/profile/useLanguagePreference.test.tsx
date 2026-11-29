import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionQuery } from '@lib/auth/useSession';
import { currentLanguage } from '@lib/i18n';
import { createQueryClient } from '@lib/query-client';
import { holdRequests, mockFetch, requestBody, testUser } from '@/test/render-app';
import { useSelectLanguage } from './useLanguagePreference';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

function renderSelect() {
  const queryClient = createQueryClient();
  queryClient.setQueryData(sessionQuery.queryKey, {
    ...testUser(),
    birthDate: null,
    passwordChangedAt: null,
  });
  const fetchMock = mockFetch((path, init) =>
    path === '/api/me' && init?.method === 'PATCH'
      ? { status: 200, body: { ...testUser(), ...(JSON.parse(init.body as string) as object) } }
      : undefined,
  );
  const held = holdRequests(fetchMock, (path, method) => path === '/api/me' && method === 'PATCH');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useSelectLanguage(), { wrapper });
  return { queryClient, fetchMock, held, select: result.current };
}

describe('useSelectLanguage', () => {
  it('saves quick switches one after another so the account ends on the last choice', async () => {
    const { queryClient, fetchMock, held, select } = renderSelect();

    act(() => {
      select('en');
      select('pt');
    });

    await waitFor(() => expect(held).toHaveLength(1));
    expect(requestBody(fetchMock, 0)).toEqual({ locale: 'en' });
    held[0]?.release();

    await waitFor(() => expect(held).toHaveLength(2));
    expect(requestBody(fetchMock, 1)).toEqual({ locale: 'pt' });
    held[1]?.release();

    await waitFor(() => expect(queryClient.isMutating()).toBe(0));
    expect(queryClient.getQueryData(sessionQuery.queryKey)?.locale).toBe('pt');
    expect(currentLanguage()).toBe('pt');
  });

  it('does not save again a language that is already the account choice', async () => {
    const { fetchMock, held, select } = renderSelect();

    act(() => select('pt'));
    await Promise.resolve();

    expect(held).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
