import { describe, expect, it } from 'vitest';
import { pushToggleState, serializeSubscription, urlBase64ToUint8Array, usesKey } from './push';

describe('urlBase64ToUint8Array', () => {
  it('decodes unpadded base64url into bytes', () => {
    expect([...urlBase64ToUint8Array('AQID')]).toEqual([1, 2, 3]);
    expect([...urlBase64ToUint8Array('_-8')]).toEqual([255, 239]);
  });

  it('restores the missing padding', () => {
    expect([...urlBase64ToUint8Array('AQI')]).toEqual([1, 2]);
    expect([...urlBase64ToUint8Array('AQ')]).toEqual([1]);
  });
});

describe('serializeSubscription', () => {
  const subscription = (json: PushSubscriptionJSON) => ({ toJSON: () => json }) as PushSubscription;

  it('sends only the endpoint and the keys', () => {
    const json = { endpoint: 'https://push.example/1', keys: { p256dh: 'key', auth: 'secret' } };
    expect(serializeSubscription(subscription(json))).toEqual(json);
  });

  it('refuses an incomplete subscription', () => {
    expect(serializeSubscription(subscription({ endpoint: 'https://push.example/1' }))).toBeNull();
    expect(serializeSubscription(subscription({ keys: { p256dh: 'key', auth: 'secret' } }))).toBeNull();
    expect(
      serializeSubscription(subscription({ endpoint: 'https://push.example/1', keys: { p256dh: 'key' } })),
    ).toBeNull();
  });
});

describe('usesKey', () => {
  const withKey = (key: Uint8Array | null) =>
    ({ options: { applicationServerKey: key?.buffer ?? null } }) as unknown as PushSubscription;

  it('tells whether the subscription was made with the current server key', () => {
    const key = Uint8Array.of(1, 2, 3);
    expect(usesKey(withKey(Uint8Array.of(1, 2, 3)), key)).toBe(true);
    expect(usesKey(withKey(Uint8Array.of(1, 2, 4)), key)).toBe(false);
    expect(usesKey(withKey(Uint8Array.of(1, 2)), key)).toBe(false);
    expect(usesKey(withKey(null), key)).toBe(false);
  });
});

describe('pushToggleState', () => {
  const base = { supported: true, publicKey: 'key', permission: 'default', subscribed: false } as const;

  it('is hidden when the browser cannot do push or the server has no key', () => {
    expect(pushToggleState({ ...base, supported: false })).toBe('hidden');
    expect(pushToggleState({ ...base, publicKey: null })).toBe('hidden');
    expect(pushToggleState({ ...base, publicKey: undefined })).toBe('hidden');
  });

  it('shows the blocked state when the permission was denied', () => {
    expect(pushToggleState({ ...base, permission: 'denied' })).toBe('denied');
    expect(pushToggleState({ ...base, permission: 'denied', subscribed: true })).toBe('denied');
  });

  it('is on only with granted permission and a subscription', () => {
    expect(pushToggleState({ ...base, permission: 'granted', subscribed: true })).toBe('on');
    expect(pushToggleState({ ...base, permission: 'granted' })).toBe('off');
    expect(pushToggleState({ ...base, subscribed: true })).toBe('off');
    expect(pushToggleState(base)).toBe('off');
  });
});
