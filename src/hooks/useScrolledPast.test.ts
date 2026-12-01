import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScrolledPast } from './useScrolledPast';

type Report = (entries: Partial<IntersectionObserverEntry>[]) => void;

function stubObserver() {
  const reports: Report[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: Report) {
        reports.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  return (entry: Partial<IntersectionObserverEntry>) => act(() => reports.at(-1)?.([entry]));
}

const above = { isIntersecting: false, boundingClientRect: { bottom: -10 } as DOMRectReadOnly };
const below = { isIntersecting: false, boundingClientRect: { bottom: 2000 } as DOMRectReadOnly };
const inView = { isIntersecting: true, boundingClientRect: { bottom: 120 } as DOMRectReadOnly };

describe('useScrolledPast', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tells when the element went above the screen, not below it', () => {
    const report = stubObserver();
    const ref = { current: document.createElement('section') };
    const { result } = renderHook(() => useScrolledPast(ref));

    report(above);
    expect(result.current).toBe(true);
    report(inView);
    expect(result.current).toBe(false);
    report(below);
    expect(result.current).toBe(false);
  });

  it('stays false while inactive', () => {
    const report = stubObserver();
    const ref = { current: document.createElement('section') };
    const { result } = renderHook(() => useScrolledPast(ref, false));

    report(above);
    expect(result.current).toBe(false);
  });
});
