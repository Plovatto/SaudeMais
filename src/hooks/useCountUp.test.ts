import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { useCountUp } from './useCountUp';

const setMotion = (allowed: boolean) => stubMatchMedia(() => allowed);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('useCountUp', () => {
  it('shows the target at once when motion is reduced', () => {
    setMotion(false);
    const { result } = renderHook(() => useCountUp(12));
    expect(result.current).toBe(12);
  });

  it('counts from zero up to the target', () => {
    setMotion(true);
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const { result } = renderHook(() => useCountUp(40, 100));
    expect(result.current).toBe(0);
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(40);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current).toBe(40);
  });
});
