import { afterEach, describe, expect, it } from 'vitest';
import { forgetReloadedScroll } from './scroll-key';

const SCROLL_POSITIONS = 'react-router-scroll-positions';

const saved = (): unknown => JSON.parse(sessionStorage.getItem(SCROLL_POSITIONS) ?? 'null');

function openEntry(key: string, positions: Record<string, number>) {
  window.history.replaceState({ usr: null, key, idx: 0 }, '');
  sessionStorage.setItem(SCROLL_POSITIONS, JSON.stringify(positions));
}

afterEach(() => {
  sessionStorage.clear();
  window.history.replaceState(null, '');
});

describe('forgetReloadedScroll', () => {
  it('drops the saved position of the reloaded page, so it opens at the top', () => {
    openEntry('abc', { abc: 3000, def: 1500 });

    forgetReloadedScroll(true);

    expect(saved()).toEqual({ def: 1500 });
  });

  it('keeps every position on a normal visit, so back and forward restore them', () => {
    openEntry('abc', { abc: 3000, def: 1500 });

    forgetReloadedScroll(false);

    expect(saved()).toEqual({ abc: 3000, def: 1500 });
  });

  it('leaves the storage alone when nothing was saved for the page', () => {
    openEntry('abc', { def: 1500 });

    forgetReloadedScroll(true);

    expect(saved()).toEqual({ def: 1500 });
  });

  it('ignores a history entry without a key', () => {
    sessionStorage.setItem(SCROLL_POSITIONS, JSON.stringify({ abc: 3000 }));

    forgetReloadedScroll(true);

    expect(saved()).toEqual({ abc: 3000 });
  });
});
