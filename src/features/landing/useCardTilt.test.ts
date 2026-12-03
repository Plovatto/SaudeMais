import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { useCardTilt } from './useCardTilt';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const fakeFrames = () =>
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });

function setup() {
  const node = document.createElement('div');
  vi.spyOn(node, 'getBoundingClientRect').mockReturnValue({
    left: 100,
    top: 50,
    width: 200,
    height: 100,
  } as DOMRect);
  const { result } = renderHook(() => useCardTilt<HTMLElement>());
  const cleanup = result.current(node);
  return { node, cleanup };
}

function move(node: HTMLElement, clientX: number, clientY: number) {
  act(() => {
    node.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY }));
    vi.advanceTimersByTime(20);
  });
}

describe('useCardTilt', () => {
  it('does nothing without a fine pointer', () => {
    stubMatchMedia((query) => query.includes('prefers-reduced-motion'));
    fakeFrames();
    const { node } = setup();
    move(node, 300, 50);
    expect(node.style.getPropertyValue('--lp-rx')).toBe('');
  });

  it('does nothing when motion is reduced', () => {
    stubMatchMedia((query) => !query.includes('prefers-reduced-motion'));
    fakeFrames();
    const { node } = setup();
    move(node, 300, 50);
    expect(node.style.getPropertyValue('--lp-rx')).toBe('');
  });

  it('writes the pointer position and a tilt from -1 to 1, and resets on leave', () => {
    stubMatchMedia(() => true);
    fakeFrames();
    const { node } = setup();
    move(node, 300, 50);
    expect(node.style.getPropertyValue('--lp-mx')).toBe('200px');
    expect(node.style.getPropertyValue('--lp-my')).toBe('0px');
    expect(node.style.getPropertyValue('--lp-rx')).toBe('1');
    expect(node.style.getPropertyValue('--lp-ry')).toBe('1');
    expect(node.dataset.tilting).toBe('');
    act(() => {
      node.dispatchEvent(new MouseEvent('pointerleave'));
    });
    expect(node.style.getPropertyValue('--lp-rx')).toBe('0');
    expect(node.style.getPropertyValue('--lp-ry')).toBe('0');
    expect(node.dataset.tilting).toBeUndefined();
  });

  it('stops listening on cleanup', () => {
    stubMatchMedia(() => true);
    fakeFrames();
    const { node, cleanup } = setup();
    if (typeof cleanup === 'function') cleanup();
    move(node, 300, 50);
    expect(node.style.getPropertyValue('--lp-rx')).toBe('');
  });
});
