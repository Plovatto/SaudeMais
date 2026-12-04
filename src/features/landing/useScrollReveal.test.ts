import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type FakeObserver, stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { LANDING_REVEAL_END, LANDING_REVEAL_VIEW } from './landing-motion';
import { useScrollReveal } from './useScrollReveal';

afterEach(() => {
  vi.unstubAllGlobals();
});

const revealItem = (tag = 'p') => {
  const item = document.createElement(tag);
  item.setAttribute('data-reveal', '');
  return item;
};

function attachTo(container: HTMLElement, view?: IntersectionObserverInit) {
  const { result } = renderHook(() => useScrollReveal<HTMLElement>(view));
  const cleanup = result.current(container);
  return typeof cleanup === 'function' ? cleanup : undefined;
}

function setup() {
  const container = document.createElement('div');
  const first = revealItem();
  const second = revealItem();
  const third = revealItem();
  container.append(first, second, third);
  return { container, first, second, third, attach: () => attachTo(container) };
}

const ROOT = { top: 72, bottom: 792 } as DOMRectReadOnly;

const report = (observer: FakeObserver, entries: Partial<IntersectionObserverEntry>[]) =>
  act(() => observer.callback(entries));

const entering = (target: Element) => ({ isIntersecting: true, target, rootBounds: ROOT });

const leaving = (target: Element, top: number) => ({
  isIntersecting: false,
  target,
  rootBounds: ROOT,
  boundingClientRect: { top } as DOMRectReadOnly,
});

const state = (element: HTMLElement) => [element.dataset.reveal, element.dataset.revealFrom];

describe('useScrollReveal', () => {
  it('hides nothing and watches nothing when motion is reduced', () => {
    stubMatchMedia(() => false);
    const instances = stubIntersectionObserver();
    const { container, attach } = setup();
    attach();
    expect(container.querySelector('[data-reveal="hidden"]')).toBeNull();
    expect(instances).toHaveLength(0);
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

  it('starts every item hidden below and watches them all with one observer', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { first, second, third, attach } = setup();
    attach();
    expect([first, second, third].map(state)).toEqual([
      ['hidden', 'below'],
      ['hidden', 'below'],
      ['hidden', 'below'],
    ]);
    expect(instances).toHaveLength(1);
    expect(instances[0]?.observed).toEqual([first, second, third]);
    expect(instances[0]?.options).toEqual(LANDING_REVEAL_VIEW);
  });

  it('plays the entrance of what is already on screen, staggered by batch', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { first, second, third, attach } = setup();
    attach();

    report(instances[0]!, [entering(first), entering(second), leaving(third, 2000)]);

    expect(first.dataset.reveal).toBe('shown');
    expect(second.dataset.reveal).toBe('shown');
    expect(third.dataset.reveal).toBe('hidden');
    expect(first.style.getPropertyValue('--lp-i')).toBe('0');
    expect(second.style.getPropertyValue('--lp-i')).toBe('1');
  });

  it('hides an item on the side it leaves from and replays its entrance when it comes back', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { first, second, attach } = setup();
    attach();
    const observer = instances[0]!;
    report(observer, [entering(first), entering(second)]);

    report(observer, [leaving(first, -200)]);
    expect(state(first)).toEqual(['hidden', 'above']);

    report(observer, [leaving(second, 900)]);
    expect(state(second)).toEqual(['hidden', 'below']);

    report(observer, [entering(first)]);
    expect(state(first)).toEqual(['shown', 'above']);
    expect(first.style.getPropertyValue('--lp-i')).toBe('0');
    expect(observer.unobserve).not.toHaveBeenCalled();
  });

  it('watches a clipped section title through its wrapper, which has a visible area', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const container = document.createElement('section');
    const intro = document.createElement('div');
    const title = revealItem('h2');
    title.setAttribute('data-reveal-title', '');
    intro.append(title);
    container.append(intro);
    attachTo(container);
    const observer = instances[0]!;
    expect(observer.observed).toEqual([intro]);

    report(observer, [entering(intro)]);
    expect(title.dataset.reveal).toBe('shown');

    report(observer, [leaving(intro, -300)]);
    expect(state(title)).toEqual(['hidden', 'above']);
  });

  it('reveals both a block and the clipped title it wraps', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const container = document.createElement('section');
    const block = revealItem('div');
    const title = revealItem('h2');
    title.setAttribute('data-reveal-title', '');
    block.append(title);
    container.append(block);
    attachTo(container);
    const observer = instances[0]!;
    expect(observer.observed).toEqual([block]);

    report(observer, [entering(block)]);

    expect(block.dataset.reveal).toBe('shown');
    expect(title.dataset.reveal).toBe('shown');
  });

  it('caps the stagger index', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const container = document.createElement('div');
    const items = Array.from({ length: 9 }, () => revealItem());
    container.append(...items);
    attachTo(container);
    report(instances[0]!, items.map(entering));
    expect(items.at(-1)?.style.getPropertyValue('--lp-i')).toBe('6');
  });

  it('takes another view for the end of the page', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { container } = setup();
    attachTo(container, LANDING_REVEAL_END);
    expect(instances[0]?.options).toEqual(LANDING_REVEAL_END);
  });

  it('stops observing on cleanup', () => {
    stubMatchMedia(() => true);
    const instances = stubIntersectionObserver();
    const { attach } = setup();
    attach()?.();
    expect(instances[0]?.disconnect).toHaveBeenCalled();
  });
});
