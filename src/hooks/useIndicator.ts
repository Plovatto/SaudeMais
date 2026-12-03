import { useCallback, useLayoutEffect, useState, type RefObject } from 'react';

export interface IndicatorBox {
  left: number;
  top: number;
  width: number;
  height: number;
  animate: boolean;
}

export interface IndicatorTargets {
  active: string;
  item: string;
  label?: string | undefined;
}

const sameBox = (a: IndicatorBox, b: Omit<IndicatorBox, 'animate'>) =>
  a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;

export function useIndicator(
  containerRef: RefObject<HTMLElement | null>,
  key: string,
  enabled: boolean,
  { active, item, label }: IndicatorTargets,
) {
  const [box, setBox] = useState<IndicatorBox | null>(null);
  const measure = useCallback(() => {
    const current = containerRef.current?.querySelector<HTMLElement>(active);
    setBox((previous) => {
      if (!current) return null;
      const target = (label && current.querySelector<HTMLElement>(label)) || current;
      const next = {
        left: target.offsetLeft,
        top: target.offsetTop,
        width: target.offsetWidth,
        height: target.offsetHeight,
      };
      if (previous && sameBox(previous, next)) return previous;
      return { ...next, animate: previous !== null };
    });
  }, [containerRef, active, label]);

  useLayoutEffect(() => {
    if (enabled) measure();
  });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!enabled || !container) return;
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(container);
      container.querySelectorAll(item).forEach((node) => observer.observe(node));
      void document.fonts?.ready.then(measure);
      return () => observer.disconnect();
    }
  }, [containerRef, key, enabled, measure, item]);

  return box;
}
