import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearToken, saveToken } from './token-store';

const unsubscribeLocalPush = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock('@lib/pwa/push', () => ({ unsubscribeLocalPush }));

async function dropPush() {
  vi.resetModules();
  const { dropPushWithoutSession } = await import('./session');
  dropPushWithoutSession();
}

beforeEach(() => {
  clearToken();
  unsubscribeLocalPush.mockClear();
});

afterEach(() => {
  clearToken();
});

describe('push subscription without a session', () => {
  it('removes the browser subscription when a tab-only session is gone on the next load', async () => {
    await dropPush();

    expect(unsubscribeLocalPush).toHaveBeenCalledTimes(1);
  });

  it('keeps the subscription while a tab-only session is still open', async () => {
    saveToken('tab-token', false);

    await dropPush();

    expect(unsubscribeLocalPush).not.toHaveBeenCalled();
  });

  it('keeps the subscription while a remembered session exists', async () => {
    saveToken('remembered', true);

    await dropPush();

    expect(unsubscribeLocalPush).not.toHaveBeenCalled();
  });
});
