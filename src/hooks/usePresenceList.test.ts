import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { usePresenceList } from './usePresenceList';

const EXIT = 160;

interface Row {
  id: string;
  label: string;
}

const row = (id: string, label = id): Row => ({ id, label });
const getKey = (item: Row) => item.id;

function setup(items: Row[]) {
  return renderHook(({ items: value }) => usePresenceList(value, getKey, EXIT), {
    initialProps: { items },
  });
}

const states = (entries: { key: string; state: string }[]) => entries.map((e) => `${e.key}:${e.state}`);

describe('usePresenceList', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubMatchMedia((query) => query === MOTION_QUERY);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('treats the first render as already present', () => {
    const { result } = setup([row('a'), row('b')]);
    expect(states(result.current)).toEqual(['a:idle', 'b:idle']);
  });

  it('marks items added later as entering, in their place', () => {
    const { result, rerender } = setup([row('a'), row('c')]);
    rerender({ items: [row('a'), row('b'), row('c')] });
    expect(states(result.current)).toEqual(['a:idle', 'b:entering', 'c:idle']);
  });

  it('keeps a removed item where it was until its exit ends', () => {
    const { result, rerender } = setup([row('a'), row('b'), row('c')]);
    rerender({ items: [row('a'), row('c')] });
    expect(states(result.current)).toEqual(['a:idle', 'b:leaving', 'c:idle']);
    expect(result.current[1]?.item).toEqual(row('b'));

    act(() => {
      vi.advanceTimersByTime(EXIT);
    });
    expect(states(result.current)).toEqual(['a:idle', 'c:idle']);
  });

  it('times each exit on its own', () => {
    const { result, rerender } = setup([row('a'), row('b'), row('c')]);
    rerender({ items: [row('b'), row('c')] });
    act(() => {
      vi.advanceTimersByTime(EXIT / 2);
    });
    rerender({ items: [row('c')] });
    act(() => {
      vi.advanceTimersByTime(EXIT / 2);
    });
    expect(states(result.current)).toEqual(['b:leaving', 'c:idle']);
    act(() => {
      vi.advanceTimersByTime(EXIT / 2);
    });
    expect(states(result.current)).toEqual(['c:idle']);
  });

  it('brings back an item that returns before its exit ends', () => {
    const { result, rerender } = setup([row('a'), row('b')]);
    rerender({ items: [row('a')] });
    rerender({ items: [row('a'), row('b')] });
    act(() => {
      vi.advanceTimersByTime(EXIT);
    });
    expect(states(result.current)).toEqual(['a:idle', 'b:idle']);
  });

  it('always shows the latest data of items that stay', () => {
    const { result, rerender } = setup([row('a', 'old')]);
    rerender({ items: [row('a', 'new')] });
    expect(result.current[0]?.item.label).toBe('new');
  });

  it('skips enter and exit states when motion is reduced', () => {
    stubMatchMedia((query) => query !== MOTION_QUERY);
    const { result, rerender } = setup([row('a'), row('b')]);
    rerender({ items: [row('b'), row('c')] });
    expect(states(result.current)).toEqual(['b:idle', 'c:idle']);
  });
});
