import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCycle } from './useCycle';

const STEPS = [1000, 2000, 3000];

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

const advance = (...durations: number[]) => {
  for (const ms of durations)
    act(() => {
      vi.advanceTimersByTime(ms);
    });
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  setVisibility('visible');
});

describe('useCycle', () => {
  it('holds each step for its own duration', () => {
    const { result } = renderHook(() => useCycle(STEPS, true));
    advance(999);
    expect(result.current.step).toBe(0);
    advance(1);
    expect(result.current.step).toBe(1);
    advance(1999);
    expect(result.current.step).toBe(1);
    advance(1);
    expect(result.current.step).toBe(2);
    advance(3000);
    expect(result.current).toEqual({ step: 0, done: false });
  });

  it('does not advance while inactive', () => {
    const { result } = renderHook(() => useCycle(STEPS, false));
    advance(20000);
    expect(result.current).toEqual({ step: 0, done: false });
  });

  it('stays on step 0 with a single step', () => {
    const { result } = renderHook(() => useCycle([1000], true));
    advance(5000);
    expect(result.current).toEqual({ step: 0, done: false });
  });

  it('freezes while the tab is hidden and resumes from the same step', () => {
    const { result } = renderHook(() => useCycle(STEPS, true));
    advance(1000);
    expect(result.current.step).toBe(1);
    setVisibility('hidden');
    advance(10000);
    expect(result.current.step).toBe(1);
    setVisibility('visible');
    advance(1999);
    expect(result.current.step).toBe(1);
    advance(1);
    expect(result.current.step).toBe(2);
  });

  it('stops on the last step after the given rounds', () => {
    const { result } = renderHook(() => useCycle(STEPS, true, { rounds: 2 }));
    advance(...STEPS);
    expect(result.current).toEqual({ step: 0, done: false });
    advance(1000, 2000);
    expect(result.current).toEqual({ step: 2, done: false });
    advance(3000);
    expect(result.current).toEqual({ step: 2, done: true });
    advance(30000);
    expect(result.current).toEqual({ step: 2, done: true });
  });

  it('starts over when it becomes active again after finishing', () => {
    const { result, rerender } = renderHook(({ active }) => useCycle(STEPS, active, { rounds: 1 }), {
      initialProps: { active: true },
    });
    advance(...STEPS);
    expect(result.current).toEqual({ step: 2, done: true });
    rerender({ active: false });
    expect(result.current.done).toBe(true);
    rerender({ active: true });
    expect(result.current).toEqual({ step: 0, done: false });
    advance(1000);
    expect(result.current.step).toBe(1);
  });

  it('keeps its step while paused by an inactive flag in the middle of a run', () => {
    const { result, rerender } = renderHook(({ active }) => useCycle(STEPS, active), {
      initialProps: { active: true },
    });
    advance(1000);
    rerender({ active: false });
    advance(10000);
    expect(result.current.step).toBe(1);
    rerender({ active: true });
    advance(2000);
    expect(result.current.step).toBe(2);
  });
});
