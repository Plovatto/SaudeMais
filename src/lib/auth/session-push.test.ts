import { afterEach, describe, expect, it, vi } from 'vitest';

const unsubscribeLocalPush = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock('@lib/pwa/push', () => ({ unsubscribeLocalPush }));

import { dropPushWithoutSession } from './session';
import { clearToken, saveToken } from './token-store';

afterEach(() => {
  clearToken();
  unsubscribeLocalPush.mockClear();
});

describe('push subscription without a session', () => {
  it('removes the browser subscription when a tab-only session is gone on the next load', () => {
    dropPushWithoutSession();

    expect(unsubscribeLocalPush).toHaveBeenCalledTimes(1);
  });

  it('keeps the subscription while a tab-only session is still open', () => {
    saveToken('tab-token', false);

    dropPushWithoutSession();

    expect(unsubscribeLocalPush).not.toHaveBeenCalled();
  });

  it('keeps the subscription while a remembered session exists', () => {
    saveToken('remembered', true);

    dropPushWithoutSession();

    expect(unsubscribeLocalPush).not.toHaveBeenCalled();
  });
});
