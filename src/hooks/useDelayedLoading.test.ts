import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOADER_DELAY_MS, LOADER_MIN_MS, useDelayedLoading } from './useDelayedLoading';

describe('useDelayedLoading', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const render = (pending: boolean) =>
    renderHook(({ value }) => useDelayedLoading(value), { initialProps: { value: pending } });

  it('never shows the loader when the answer comes back quickly', () => {
    const { result, rerender } = render(true);
    expect(result.current).toEqual({ loading: true, visible: false });
    act(() => {
      vi.advanceTimersByTime(LOADER_DELAY_MS - 10);
    });
    rerender({ value: false });
    expect(result.current).toEqual({ loading: false, visible: false });
    act(() => {
      vi.advanceTimersByTime(LOADER_MIN_MS);
    });
    expect(result.current.visible).toBe(false);
  });

  it('keeps a loader that appeared on screen for the minimum time', () => {
    const { result, rerender } = render(true);
    act(() => {
      vi.advanceTimersByTime(LOADER_DELAY_MS);
    });
    expect(result.current).toEqual({ loading: true, visible: true });
    act(() => {
      vi.advanceTimersByTime(50);
    });
    rerender({ value: false });
    expect(result.current).toEqual({ loading: true, visible: true });
    act(() => {
      vi.advanceTimersByTime(LOADER_MIN_MS - 60);
    });
    expect(result.current.loading).toBe(true);
    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(result.current).toEqual({ loading: false, visible: false });
  });

  it('lets go at once when the loader already stayed long enough', () => {
    const { result, rerender } = render(true);
    act(() => {
      vi.advanceTimersByTime(LOADER_DELAY_MS + LOADER_MIN_MS);
    });
    rerender({ value: false });
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(result.current.loading).toBe(false);
  });

  it('starts idle when there is nothing to wait for', () => {
    expect(render(false).result.current).toEqual({ loading: false, visible: false });
  });
});
