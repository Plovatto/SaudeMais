import type { Location } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createScrollKey } from './scroll-key';

const at = (key: string): Location => ({ key, pathname: '/', search: '', hash: '', state: null });

describe('createScrollKey', () => {
  it('gives the first page after a reload a fresh key, so it opens at the top', () => {
    const scrollKey = createScrollKey(true);

    expect(scrollKey(at('abc'))).toBe('abc:reloaded');
    expect(scrollKey(at('def'))).toBe('def');
  });

  it('keeps the history keys on a normal visit, so back and forward restore the position', () => {
    const scrollKey = createScrollKey(false);

    expect(scrollKey(at('abc'))).toBe('abc');
    expect(scrollKey(at('def'))).toBe('def');
    expect(scrollKey(at('abc'))).toBe('abc');
  });
});
