import { describe, expect, it } from 'vitest';
import { revealInRow } from './scroll-row';

const box = (left: number, right: number) => ({ getBoundingClientRect: () => ({ left, right }) });

const item = (left: number, right: number) => Object.assign(document.createElement('span'), box(left, right));

function rowAt(left: number, right: number, start = 0) {
  let scrolled = start;
  const row = Object.assign(document.createElement('div'), box(left, right));
  Object.defineProperty(row, 'scrollLeft', {
    get: () => scrolled,
    set: (value: number) => (scrolled = value),
  });
  return { row, scrolled: () => scrolled };
}

describe('revealInRow', () => {
  it('scrolls the row forward to show an item past its end edge', () => {
    const { row, scrolled } = rowAt(0, 200);
    revealInRow(row, item(250, 320));
    expect(scrolled()).toBe(120);
  });

  it('scrolls the row back to show an item before its start edge', () => {
    const { row, scrolled } = rowAt(0, 200, 80);
    revealInRow(row, item(-30, 40));
    expect(scrolled()).toBe(50);
  });

  it('moves by the same distance in a right-to-left row, where scrollLeft is negative', () => {
    const { row, scrolled } = rowAt(0, 200, -150);
    revealInRow(row, item(-60, 20));
    expect(scrolled()).toBe(-210);
  });

  it('leaves the row alone when the item is already visible', () => {
    const { row, scrolled } = rowAt(0, 200, 10);
    revealInRow(row, item(20, 90));
    revealInRow(row, null);
    expect(scrolled()).toBe(10);
  });

  it('leaves a hidden row with no width alone', () => {
    const { row, scrolled } = rowAt(0, 0, 0);
    revealInRow(row, item(0, 0));
    expect(scrolled()).toBe(0);
  });

  it('aligns an item wider than the row to the row start', () => {
    const { row, scrolled } = rowAt(0, 200, 40);
    revealInRow(row, item(60, 320));
    expect(scrolled()).toBe(100);
  });

  it('aligns an item wider than a right-to-left row to its right edge', () => {
    const { row, scrolled } = rowAt(0, 200, -40);
    row.style.direction = 'rtl';
    document.body.append(row);
    revealInRow(row, item(-180, 150));
    expect(scrolled()).toBe(-90);
    row.remove();
  });
});
