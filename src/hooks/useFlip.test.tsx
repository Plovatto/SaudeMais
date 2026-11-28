import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { MOTION_MS } from '@lib/motion';
import { useFlip } from './useFlip';

interface ListProps {
  order: string[];
  tops: Record<string, number>;
  origin?: number;
  shift?: Record<string, number>;
  relativeTo?: 'container' | 'viewport';
}

function List({ order, tops, origin = 0, shift = {}, relativeTo }: ListProps) {
  const ref = useRef<HTMLUListElement>(null);
  useFlip(ref, order.join(), relativeTo);
  return (
    <ul ref={ref} data-top={origin}>
      {order.map((id) => (
        <li
          key={id}
          data-flip
          data-id={id}
          data-offset={tops[id] ?? 0}
          data-top={(tops[id] ?? 0) + origin + (shift[id] ?? 0)}
        />
      ))}
    </ul>
  );
}

const animate = vi.fn();
const cancel = vi.fn();
const halfway = { cancel, effect: { getComputedTiming: () => ({ progress: 0.5 }) } };

function animatedIds() {
  return animate.mock.contexts.map((element) => (element as HTMLElement).dataset.id);
}

describe('useFlip', () => {
  beforeEach(() => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    animate.mockReset().mockReturnValue(halfway);
    cancel.mockReset();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const top = Number(this.dataset.top ?? 0);
      return { top, bottom: top + 40, left: 0, right: 100, width: 100, height: 40, x: 0, y: top } as DOMRect;
    });
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true });
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      get(this: HTMLElement) {
        return this.dataset.offset === undefined ? null : this.parentElement;
      },
      configurable: true,
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
      get(this: HTMLElement) {
        return Number(this.dataset.offset ?? 0);
      },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    Reflect.deleteProperty(HTMLElement.prototype, 'offsetParent');
    Reflect.deleteProperty(HTMLElement.prototype, 'offsetTop');
  });

  it('does not animate the first render', () => {
    render(<List order={['a', 'b']} tops={{ a: 0, b: 40 }} />);
    expect(animate).not.toHaveBeenCalled();
  });

  it('slides the items that moved from where they were', () => {
    const { rerender } = render(<List order={['a', 'b', 'c']} tops={{ a: 0, b: 40, c: 80 }} />);
    rerender(<List order={['b', 'c']} tops={{ b: 0, c: 40 }} />);
    expect(animatedIds()).toEqual(['b', 'c']);
    expect(animate).toHaveBeenCalledWith(
      [{ transform: 'translateY(40px)' }, { transform: 'none' }],
      expect.objectContaining({ duration: MOTION_MS.base, composite: 'add' }),
    );
  });

  it('ignores moves under one pixel and shifts of the whole list', () => {
    const { rerender } = render(<List order={['a', 'b']} tops={{ a: 0, b: 40 }} />);
    rerender(<List order={['a', 'b']} tops={{ a: 0.5, b: 40 }} origin={120} />);
    expect(animate).not.toHaveBeenCalled();
  });

  it('can follow items that move on screen with their container, like a stack pinned to the bottom', () => {
    const { rerender } = render(<List order={['a']} tops={{ a: 0 }} origin={500} relativeTo="viewport" />);
    rerender(<List order={['a', 'b']} tops={{ a: 0, b: 40 }} origin={460} relativeTo="viewport" />);
    expect(animatedIds()).toEqual(['a']);
  });

  it('measures where items sit, not where an entrance animation has moved them', () => {
    const { rerender } = render(<List order={['a']} tops={{ a: 0 }} shift={{ a: 12 }} />);
    rerender(<List order={['a', 'b']} tops={{ a: 0, b: 40 }} />);
    expect(animate).not.toHaveBeenCalled();
  });

  it('cancels a running slide and starts the next one from where it is on screen', () => {
    const { rerender } = render(<List order={['a', 'b', 'c']} tops={{ a: 0, b: 40, c: 80 }} />);
    rerender(<List order={['b', 'c']} tops={{ b: 0, c: 40 }} />);
    rerender(<List order={['c']} tops={{ c: 0 }} />);
    expect(cancel).toHaveBeenCalled();
    expect(animate).toHaveBeenLastCalledWith(
      [{ transform: 'translateY(60px)' }, { transform: 'none' }],
      expect.anything(),
    );
  });

  it('stays still when motion is reduced', () => {
    stubMatchMedia((query) => query !== MOTION_QUERY);
    const { rerender } = render(<List order={['a', 'b']} tops={{ a: 0, b: 40 }} />);
    rerender(<List order={['b']} tops={{ b: 0 }} />);
    expect(animate).not.toHaveBeenCalled();
  });
});
