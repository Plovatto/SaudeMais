import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@lib/query-keys';
import { assistantApi } from './assistant-api';
import { useAssistantConversation } from './useAssistant';

vi.mock('./assistant-api', () => ({
  assistantApi: {
    state: vi.fn(),
    confirm: vi.fn(),
    cancel: vi.fn(),
  },
}));

const scope = { mode: 'help', role: 'patient' } as const;

function setup() {
  vi.mocked(assistantApi.state).mockResolvedValue({
    enabled: true,
    messages: [],
    suggestions: [],
    usage: { used: 0, limit: 10 },
    consentRequired: false,
  });
  vi.mocked(assistantApi.confirm).mockResolvedValue({ messages: [] });
  vi.mocked(assistantApi.cancel).mockResolvedValue({ messages: [] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(() => useAssistantConversation(scope), { wrapper });
  const invalidated = () => invalidate.mock.calls.map(([filters]) => filters?.queryKey);
  return { view, invalidated };
}

describe('useAssistantConversation resolve', () => {
  it('refreshes bookings, doctor data and time off after a confirmed action', async () => {
    const { view, invalidated } = setup();

    act(() => view.result.current.resolve('act-1', 'confirm'));

    await waitFor(() => expect(invalidated()).toContainEqual(queryKeys.doctorTimeOff));
    expect(invalidated()).toContainEqual(queryKeys.patient.all);
    expect(invalidated()).toContainEqual(queryKeys.doctor.all);
    expect(invalidated()).toContainEqual(queryKeys.assistant.state(scope.mode, scope.role));
  });

  it('only refreshes the conversation after a cancelled action', async () => {
    const { view, invalidated } = setup();

    act(() => view.result.current.resolve('act-1', 'cancel'));

    await waitFor(() => expect(assistantApi.cancel).toHaveBeenCalledWith('act-1'));
    await waitFor(() =>
      expect(invalidated()).toContainEqual(queryKeys.assistant.state(scope.mode, scope.role)),
    );
    expect(invalidated()).not.toContainEqual(queryKeys.patient.all);
    expect(invalidated()).not.toContainEqual(queryKeys.doctor.all);
    expect(invalidated()).not.toContainEqual(queryKeys.doctorTimeOff);
  });
});
