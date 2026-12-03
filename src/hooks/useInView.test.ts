import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubIntersectionObserver } from '@/test/intersection-observer';
import { useInView } from './useInView';

afterEach(() => {
  vi.unstubAllGlobals();
});

function attach(options?: Parameters<typeof useInView>[0]) {
  const instances = stubIntersectionObserver();
  const hook = renderHook(() => useInView<HTMLElement>(options));
  const element = document.createElement('section');
  act(() => {
    hook.result.current[0](element);
  });
  const report = (isIntersecting: boolean) => act(() => instances.at(-1)?.callback([{ isIntersecting }]));
  return { hook, instances, element, report };
}

describe('useInView', () => {
  it('turns true when the element intersects and false when it leaves', () => {
    const { hook, report } = attach();
    expect(hook.result.current[1]).toBe(false);
    report(true);
    expect(hook.result.current[1]).toBe(true);
    report(false);
    expect(hook.result.current[1]).toBe(false);
  });

  it('observes the element with the given options', () => {
    const { instances, element } = attach({ rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    expect(instances.at(-1)?.observed).toEqual([element]);
    expect(instances.at(-1)?.options).toEqual({ rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  });

  it('disconnects after the first intersection with once', () => {
    const { hook, instances, report } = attach({ once: true });
    expect(instances.at(-1)?.disconnect).not.toHaveBeenCalled();
    report(true);
    expect(hook.result.current[1]).toBe(true);
    expect(instances.at(-1)?.disconnect).toHaveBeenCalled();
  });

  it('disconnects when the element is detached', () => {
    const { hook, instances } = attach();
    act(() => {
      hook.result.current[0](null);
    });
    expect(instances.at(-1)?.disconnect).toHaveBeenCalled();
  });

  it('treats the element as visible when IntersectionObserver is missing', () => {
    const { result } = renderHook(() => useInView<HTMLElement>());
    expect(result.current[1]).toBe(true);
  });
});
