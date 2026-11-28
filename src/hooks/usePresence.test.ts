import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { usePresence } from './usePresence';

const EXIT = 160;

function setup(open: boolean) {
  return renderHook(({ open: value }) => usePresence(value, EXIT), { initialProps: { open } });
}

describe('usePresence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubMatchMedia((query) => query === MOTION_QUERY);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mounts with the open state and is not leaving', () => {
    expect(setup(true).result.current).toEqual({ mounted: true, leaving: false });
    expect(setup(false).result.current).toEqual({ mounted: false, leaving: false });
  });

  it('keeps the element mounted while it leaves and unmounts after the exit', () => {
    const { result, rerender } = setup(true);
    rerender({ open: false });
    expect(result.current).toEqual({ mounted: true, leaving: true });

    act(() => {
      vi.advanceTimersByTime(EXIT - 1);
    });
    expect(result.current.mounted).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toEqual({ mounted: false, leaving: false });
  });

  it('cancels the exit when it opens again mid-way', () => {
    const { result, rerender } = setup(true);
    rerender({ open: false });
    act(() => {
      vi.advanceTimersByTime(EXIT / 2);
    });
    rerender({ open: true });
    act(() => {
      vi.advanceTimersByTime(EXIT);
    });
    expect(result.current).toEqual({ mounted: true, leaving: false });
  });

  it('mounts right away when opened', () => {
    const { result, rerender } = setup(false);
    rerender({ open: true });
    expect(result.current).toEqual({ mounted: true, leaving: false });
  });

  it('unmounts at once when motion is reduced', () => {
    stubMatchMedia((query) => query !== MOTION_QUERY);
    const { result, rerender } = setup(true);
    rerender({ open: false });
    expect(result.current).toEqual({ mounted: false, leaving: false });
  });
});
