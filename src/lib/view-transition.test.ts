import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { MOTION_QUERY } from './motion';
import { endViewTransition, withViewTransition } from './view-transition';

describe('endViewTransition', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'getAnimations');
  });

  it('finishes only the page transition animations so nothing is painted over a dialog', () => {
    const animation = (pseudoElement: string | null) => ({ effect: { pseudoElement }, finish: vi.fn() });
    const page = animation('::view-transition-old(page)');
    const other = animation(null);
    Object.defineProperty(document, 'getAnimations', { value: () => [page, other], configurable: true });

    endViewTransition();

    expect(page.finish).toHaveBeenCalled();
    expect(other.finish).not.toHaveBeenCalled();
  });
});

describe('withViewTransition', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition');
  });

  it('runs the update inside a view transition when motion is allowed', () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    const transition = { ready: Promise.resolve() };
    const start = vi.fn((callback: () => void) => {
      callback();
      return transition;
    });
    Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true });
    const update = vi.fn();

    expect(withViewTransition(update)).toBe(transition);
    expect(start).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
  });

  it('just runs the update when motion is reduced', () => {
    stubMatchMedia((query) => query !== MOTION_QUERY);
    const start = vi.fn();
    Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true });
    const update = vi.fn();

    expect(withViewTransition(update)).toBeUndefined();
    expect(update).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });

  it('just runs the update when the browser has no view transitions', () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    const update = vi.fn();
    expect(withViewTransition(update)).toBeUndefined();
    expect(update).toHaveBeenCalledOnce();
  });
});
