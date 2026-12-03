import { beforeEach, describe, expect, it } from 'vitest';
import { pushOptedIn, setPushOptIn } from './push-optin';

beforeEach(() => localStorage.clear());

describe('push opt-in', () => {
  it('is off until the person turns notifications on', () => {
    expect(pushOptedIn('user-1')).toBe(false);
  });

  it('is remembered per account on this device', () => {
    setPushOptIn('user-1', true);

    expect(pushOptedIn('user-1')).toBe(true);
    expect(pushOptedIn('user-2')).toBe(false);
  });

  it('is forgotten when the person turns notifications off', () => {
    setPushOptIn('user-1', true);
    setPushOptIn('user-1', false);

    expect(pushOptedIn('user-1')).toBe(false);
  });
});
