import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { MOTION_QUERY } from './motion';
import { withViewTransition } from './view-transition';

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
