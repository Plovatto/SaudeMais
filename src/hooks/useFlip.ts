import { useLayoutEffect, useRef, type RefObject } from 'react';
import { MOTION_EASE, MOTION_MS, motionAllowed } from '@lib/motion';

function translateY(transform: string): number {
  const values = /matrix(3d)?\(([^)]+)\)/.exec(transform);
  if (!values?.[2]) return 0;
  const parts = values[2].split(',').map(Number);
  return (values[1] ? parts[13] : parts[5]) ?? 0;
}

export function useFlip(
  containerRef: RefObject<HTMLElement | null>,
  trigger: unknown,
  relativeTo: 'container' | 'viewport' = 'container',
): void {
  const positions = useRef(new WeakMap<Element, number>());
  const running = useRef(new WeakMap<Element, Animation>());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const items = [...container.querySelectorAll<HTMLElement>('[data-flip]')];
    const animate = motionAllowed() && typeof container.animate === 'function';
    const offsets = items.map((item) =>
      running.current.has(item) ? translateY(getComputedStyle(item).transform) : 0,
    );
    for (const item of items) running.current.get(item)?.cancel();
    const origin = relativeTo === 'container' ? container.getBoundingClientRect().top : 0;
    const boxes = items.map((item) => item.getBoundingClientRect());
    const viewport = window.innerHeight;

    items.forEach((item, index) => {
      const box = boxes[index];
      if (!box) return;
      const top = box.top - origin;
      const before = positions.current.get(item);
      positions.current.set(item, top);
      running.current.delete(item);
      if (!animate || before === undefined) return;
      const delta = before + (offsets[index] ?? 0) - top;
      const visible = box.bottom + delta > 0 && box.top + delta < viewport;
      if (Math.abs(delta) < 1 || !visible) return;
      running.current.set(
        item,
        item.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
          duration: MOTION_MS.base,
          easing: MOTION_EASE.inOutCubic,
          composite: 'add',
        }),
      );
    });
  }, [containerRef, trigger, relativeTo]);
}
