import type { Location } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createScrollKey } from './scroll-key';

const at = (key: string): Location => ({ key, pathname: '/', search: '', hash: '', state: null });

describe('createScrollKey', () => {
  it('gives the first page after a reload a fresh key, so it opens at the top', () => {
    const scrollKey = createScrollKey(true, '111');

    expect(scrollKey(at('abc'))).toBe('abc:111');
    expect(scrollKey(at('def'))).toBe('def');
  });

  it('never reuses the key of an earlier reload, so reloading again still opens at the top', () => {
    const firstReload = createScrollKey(true, '111');
    const secondReload = createScrollKey(true, '222');

    expect(secondReload(at('abc'))).not.toBe(firstReload(at('abc')));
  });

  it('keeps the history keys on a normal visit, so back and forward restore the position', () => {
    const scrollKey = createScrollKey(false, '111');

    expect(scrollKey(at('abc'))).toBe('abc');
    expect(scrollKey(at('def'))).toBe('def');
    expect(scrollKey(at('abc'))).toBe('abc');
  });
});
