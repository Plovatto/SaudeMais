import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVEL_ROW, rowExtra, useLevelColumns } from './useLevelColumns';

function Columns() {
  const grid = useRef<HTMLDivElement>(null);
  useLevelColumns(grid);
  return (
    <div ref={grid}>
      <div data-testid="main" />
      <div data-testid="side">
        {['a', 'b', 'c', 'd'].map((row) => (
          <p key={row} className={LEVEL_ROW} />
        ))}
      </div>
    </div>
  );
}

const sizes = { main: 0, side: 0 };

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    if (this.dataset.testid === 'main') return sizes.main;
    if (this.dataset.testid !== 'side') return 20;
    return sizes.side + 4 * (Number.parseFloat(this.style.getPropertyValue('--row-extra')) || 0);
  });
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderColumns(main: number, side: number) {
  Object.assign(sizes, { main, side });
  let resize = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  const view = render(<Columns />);
  resize();
  const extra = () => view.getByTestId('side').style.getPropertyValue('--row-extra');
  return { extra, resize: () => resize() };
}

describe('rowExtra', () => {
  it.each([
    [32, 4, 8],
    [48, 4, 12],
    [49, 4, 0],
    [96, 8, 12],
    [97, 8, 0],
    [0, 4, 0],
    [20, 0, 0],
  ])('spreads a gap of %i px over %i rows as %i px each', (gap, rows, extra) => {
    expect(rowExtra(gap, rows)).toBe(extra);
  });
});

describe('useLevelColumns', () => {
  it('pads the rows of the shorter column and stays put once level', () => {
    const { extra, resize } = renderColumns(432, 400);

    expect(extra()).toBe('8px');
    resize();
    expect(extra()).toBe('8px');
  });

  it('keeps the natural height when the gap is over the cap, dropping earlier padding', () => {
    const { extra, resize } = renderColumns(432, 400);
    sizes.main = 600;
    resize();

    expect(extra()).toBe('');
  });
});
