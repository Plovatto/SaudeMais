import { afterEach, describe, expect, it } from 'vitest';
import { captureUrlFragment, capturedFragment } from './url-fragment';

describe('url fragment', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('takes the fragment out of the address before anything else reads it, keeping it for its page', () => {
    window.history.replaceState(null, '', '/presenca?x=1#token=abc&action=cancel');

    captureUrlFragment();

    expect(window.location.hash).toBe('');
    expect(window.location.pathname + window.location.search).toBe('/presenca?x=1');
    expect(capturedFragment('/presenca')?.get('token')).toBe('abc');
    expect(capturedFragment('/presenca')?.get('action')).toBe('cancel');
    expect(capturedFragment('/login')).toBeNull();
  });

  it('keeps a plain section hash in the url', () => {
    window.history.replaceState(null, '', '/#faq');

    captureUrlFragment();

    expect(window.location.hash).toBe('#faq');
    expect(capturedFragment('/')).toBeNull();
  });

  it('still captures a parameter hash', () => {
    window.history.replaceState(null, '', '/#token=abc');

    captureUrlFragment();

    expect(window.location.hash).toBe('');
    expect(capturedFragment('/')?.get('token')).toBe('abc');
  });

  it('keeps the fragment when the address moves to the same page in another language', () => {
    window.history.replaceState(null, '', '/redefinir-senha#token=abc');

    captureUrlFragment();

    expect(capturedFragment('/en/reset-password')?.get('token')).toBe('abc');
    expect(capturedFragment('/en/confirm-email')).toBeNull();
  });
});
