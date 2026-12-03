import { describe, expect, it } from 'vitest';
import { isLocalUrl, isSkipWaiting, parseServiceWorkerMessage, SKIP_WAITING_MESSAGE } from './sw-messages';

describe('parseServiceWorkerMessage', () => {
  it('accepts the messages the service worker sends', () => {
    expect(parseServiceWorkerMessage({ type: 'push-received' })).toEqual({ type: 'push-received' });
    expect(parseServiceWorkerMessage({ type: 'push-subscription-changed' })).toEqual({
      type: 'push-subscription-changed',
    });
    expect(parseServiceWorkerMessage({ type: 'navigate', url: '/notificacoes?perfil=paciente' })).toEqual({
      type: 'navigate',
      url: '/notificacoes?perfil=paciente',
    });
  });

  it.each([
    null,
    'push-received',
    {},
    { type: 'other' },
    { type: 'navigate' },
    { type: 'navigate', url: 42 },
    { type: 'navigate', url: 'https://evil.example' },
    { type: 'navigate', url: '//evil.example' },
  ])('ignores %j', (data) => {
    expect(parseServiceWorkerMessage(data)).toBeNull();
  });
});

describe('isLocalUrl', () => {
  it('only accepts paths of the site', () => {
    expect(isLocalUrl('/en/notifications')).toBe(true);
    expect(isLocalUrl('//evil.example')).toBe(false);
    expect(isLocalUrl('https://evil.example')).toBe(false);
  });
});

describe('isSkipWaiting', () => {
  it('recognizes the message the update prompt sends', () => {
    expect(isSkipWaiting(SKIP_WAITING_MESSAGE)).toBe(true);
    expect(isSkipWaiting({ type: 'navigate' })).toBe(false);
    expect(isSkipWaiting(undefined)).toBe(false);
  });
});
