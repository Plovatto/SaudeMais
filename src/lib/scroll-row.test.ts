import { describe, expect, it } from 'vitest';
import { revealInRow } from './scroll-row';

const box = (left: number, right: number) => ({ getBoundingClientRect: () => ({ left, right }) });

function rowAt(left: number, right: number, scrollLeft = 0) {
  return Object.assign(document.createElement('div'), box(left, right), { scrollLeft });
}

describe('revealInRow', () => {
  it('scrolls the row forward to show an item past its end edge', () => {
    const row = rowAt(0, 200);
    let scrolled = 0;
    Object.defineProperty(row, 'scrollLeft', {
      get: () => scrolled,
      set: (value: number) => (scrolled = value),
    });
    revealInRow(row, Object.assign(document.createElement('span'), box(250, 320)));
    expect(scrolled).toBe(120);
  });

  it('scrolls the row back to show an item before its start edge', () => {
    const row = rowAt(0, 200);
    let scrolled = 80;
    Object.defineProperty(row, 'scrollLeft', {
      get: () => scrolled,
      set: (value: number) => (scrolled = value),
    });
    revealInRow(row, Object.assign(document.createElement('span'), box(-30, 40)));
    expect(scrolled).toBe(50);
  });

  it('leaves the row alone when the item is already visible', () => {
    const row = rowAt(0, 200);
    let scrolled = 10;
    Object.defineProperty(row, 'scrollLeft', {
      get: () => scrolled,
      set: (value: number) => (scrolled = value),
    });
    revealInRow(row, Object.assign(document.createElement('span'), box(20, 90)));
    revealInRow(row, null);
    expect(scrolled).toBe(10);
  });
});
