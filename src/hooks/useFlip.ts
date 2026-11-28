import { useLayoutEffect, useRef, type RefObject } from 'react';
import { MOTION_EASE, MOTION_MS, motionAllowed } from '@lib/motion';

interface Slide {
  animation: Animation;
  delta: number;
}

function layoutTop(element: HTMLElement): number {
  const parent = element.offsetParent;
  if (!(parent instanceof HTMLElement)) return element.getBoundingClientRect().top;
  return parent.getBoundingClientRect().top + parent.clientTop - parent.scrollTop + element.offsetTop;
}

function remaining({ animation, delta }: Slide): number {
  const progress = animation.effect?.getComputedTiming().progress;
  return typeof progress === 'number' ? delta * (1 - progress) : 0;
}

export function useFlip(
  containerRef: RefObject<HTMLElement | null>,
  trigger: unknown,
  relativeTo: 'container' | 'viewport' = 'container',
): void {
  const positions = useRef(new WeakMap<Element, number>());
  const slides = useRef(new WeakMap<Element, Slide>());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const items = [...container.querySelectorAll<HTMLElement>('[data-flip]')];
    const animate = motionAllowed() && typeof container.animate === 'function';
    const origin = relativeTo === 'container' ? layoutTop(container) : 0;
    const tops = items.map((item) => layoutTop(item) - origin);
    const heights = items.map((item) => item.offsetHeight);
    const viewport = window.innerHeight;

    items.forEach((item, index) => {
      const top = tops[index] ?? 0;
      const before = positions.current.get(item);
      const slide = slides.current.get(item);
      const offset = slide ? remaining(slide) : 0;
      positions.current.set(item, top);
      if (slide) {
        slide.animation.cancel();
        slides.current.delete(item);
      }
      if (!animate || before === undefined) return;
      const delta = before + offset - top;
      const screenTop = top + origin + delta;
      const visible = screenTop + (heights[index] ?? 0) > 0 && screenTop < viewport;
      if (Math.abs(delta) < 1 || !visible) return;
      const animation = item.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
        duration: MOTION_MS.base,
        easing: MOTION_EASE.inOutCubic,
        composite: 'add',
      });
      slides.current.set(item, { animation, delta });
    });
  }, [containerRef, trigger, relativeTo]);
}
