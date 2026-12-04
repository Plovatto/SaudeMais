import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { useScrollReveal } from './useScrollReveal';

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup() {
  const container = document.createElement('div');
  const visible = document.createElement('p');
  const below = document.createElement('p');
  const later = document.createElement('p');
  for (const element of [visible, below, later]) element.setAttribute('data-reveal', '');
  vi.spyOn(below, 'getBoundingClientRect').mockReturnValue({ top: 2000 } as DOMRect);
  vi.spyOn(later, 'getBoundingClientRect').mockReturnValue({ top: 3000 } as DOMRect);
  container.append(visible, below, later);
  const { result } = renderHook(() => useScrollReveal<HTMLElement>());
  const attach = () => {
    const cleanup = result.current(container);
    return typeof cleanup === 'function' ? cleanup : undefined;
  };
  return { container, visible, below, later, attach };
}

describe('useScrollReveal', () => {
  it('hides nothing when motion is reduced', () => {
    stubMatchMedia(() => false);
    stubIntersectionObserver();
    const { container, attach } = setup();
    attach();
    expect(container.querySelector('[data-reveal="hidden"]')).toBeNull();
  });

  it('hides nothing when IntersectionObserver is missing', () => {
    stubMatchMedia(() => true);
    const { container, attach } = setup();
    attach();
    expect(container.querySelector('[data-reveal="hidden"]')).toBeNull();
  });

  it('hides nothing without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    stubIntersectionObserver();
    const { container, attach } = setup();
    expect(typeof window.matchMedia).not.toBe('function');
    attach();
    expect(container.querySelector('[data-reveal="hidden"]')).toBeNull();
  });

  it('leaves the reveal to the scroll timeline where the browser supports it', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    vi.stubGlobal('CSS', { supports: (rule: string) => rule === 'animation-timeline: view()' });
    const { container, visible, below, later, attach } = setup();
    attach();
    expect(container.querySelector('[data-reveal="hidden"]')).toBeNull();
    expect(instances).toHaveLength(0);
    expect([visible, below, later].map((element) => element.style.getPropertyValue('--lp-i'))).toEqual([
      '0',
      '1',
      '2',
    ]);
  });

  it('hides only what is below the fold and reveals it once in view', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { visible, below, later, attach } = setup();
    attach();
    expect(visible.dataset.reveal).toBe('');
    expect(below.dataset.reveal).toBe('hidden');
    expect(later.dataset.reveal).toBe('hidden');
    const observer = instances.at(-1)!;
    expect(observer.observed).toEqual([below, later]);
    expect(observer.options).toEqual({ threshold: 0.12, rootMargin: '0px 0px -10% 0px' });

    act(() =>
      observer.callback([
        { isIntersecting: true, target: below },
        { isIntersecting: true, target: later },
      ]),
    );
    expect(below.dataset.reveal).toBe('shown');
    expect(later.dataset.reveal).toBe('shown');
    expect(below.style.getPropertyValue('--lp-i')).toBe('0');
    expect(later.style.getPropertyValue('--lp-i')).toBe('1');
    expect(observer.unobserve).toHaveBeenCalledTimes(2);
  });

  it('keeps an element hidden while it is not intersecting', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { below, attach } = setup();
    attach();
    act(() => instances.at(-1)?.callback([{ isIntersecting: false, target: below }]));
    expect(below.dataset.reveal).toBe('hidden');
  });

  it('watches a clipped section title through its wrapper, which has a visible area', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const container = document.createElement('section');
    const intro = document.createElement('div');
    const title = document.createElement('h2');
    title.setAttribute('data-reveal', '');
    title.setAttribute('data-reveal-title', '');
    vi.spyOn(title, 'getBoundingClientRect').mockReturnValue({ top: 2000 } as DOMRect);
    intro.append(title);
    container.append(intro);
    const { result } = renderHook(() => useScrollReveal<HTMLElement>());
    result.current(container);
    const observer = instances.at(-1)!;
    expect(observer.observed).toEqual([intro]);

    act(() => observer.callback([{ isIntersecting: true, target: intro }]));

    expect(title.dataset.reveal).toBe('shown');
    expect(observer.unobserve).toHaveBeenCalledWith(intro);
  });

  it('reveals both a block and the clipped title it wraps', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const container = document.createElement('section');
    const block = document.createElement('div');
    const title = document.createElement('h2');
    block.setAttribute('data-reveal', '');
    title.setAttribute('data-reveal', '');
    title.setAttribute('data-reveal-title', '');
    for (const element of [block, title])
      vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ top: 2000 } as DOMRect);
    block.append(title);
    container.append(block);
    const { result } = renderHook(() => useScrollReveal<HTMLElement>());
    result.current(container);

    act(() => instances.at(-1)?.callback([{ isIntersecting: true, target: block }]));

    expect(block.dataset.reveal).toBe('shown');
    expect(title.dataset.reveal).toBe('shown');
  });

  it('shows at once what a jump scrolled past without it ever intersecting', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { below, later, attach } = setup();
    attach();
    vi.spyOn(below, 'getBoundingClientRect').mockReturnValue({ top: -900, bottom: -400 } as DOMRect);

    act(() => instances.at(-1)?.callback([{ isIntersecting: true, target: later }]));

    expect(later.dataset.reveal).toBe('shown');
    expect(below.dataset.reveal).toBe('shown');
    expect(below.style.getPropertyValue('--lp-i')).toBe('0');
    expect(instances.at(-1)?.unobserve).toHaveBeenCalledWith(below);
  });

  it('caps the stagger index', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const container = document.createElement('div');
    const items = Array.from({ length: 8 }, () => {
      const item = document.createElement('p');
      item.setAttribute('data-reveal', '');
      vi.spyOn(item, 'getBoundingClientRect').mockReturnValue({ top: 5000 } as DOMRect);
      return item;
    });
    container.append(...items);
    const { result } = renderHook(() => useScrollReveal<HTMLElement>());
    result.current(container);
    act(() => instances.at(-1)?.callback(items.map((target) => ({ isIntersecting: true, target }))));
    expect(items.at(-1)?.style.getPropertyValue('--lp-i')).toBe('5');
  });

  it('stops observing on cleanup', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { attach } = setup();
    attach()?.();
    expect(instances.at(-1)?.disconnect).toHaveBeenCalled();
  });
});
