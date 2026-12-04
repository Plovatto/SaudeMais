import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { queryKeys } from '@lib/query-keys';
import { refreshUser } from './user-cache';

describe('refreshUser', () => {
  it('refreshes the user, the lists, the totals and the audit log', () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    refreshUser(queryClient, 'u1');

    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toContainEqual(queryKeys.adminUsers.detail('u1'));
    expect(keys).toContainEqual(queryKeys.adminUsers.lists);
    expect(keys).toContainEqual(queryKeys.adminHome);
    expect(keys).toContainEqual(queryKeys.adminAuditAll);
  });
});
