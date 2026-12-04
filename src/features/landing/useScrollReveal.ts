import { useCallback, type RefCallback } from 'react';
import { motionAllowed } from '@lib/motion';
import { LANDING_REVEAL_VIEW, LANDING_STAGGER_CAP } from './landing-motion';

const watchedOf = (target: HTMLElement): Element =>
  target.hasAttribute('data-reveal-title') ? (target.parentElement ?? target) : target;

const sideOf = ({ boundingClientRect, rootBounds }: IntersectionObserverEntry) =>
  boundingClientRect.top < (rootBounds?.top ?? 0) ? 'above' : 'below';

export function useScrollReveal<T extends HTMLElement>(
  view: IntersectionObserverInit = LANDING_REVEAL_VIEW,
): RefCallback<T> {
  return useCallback(
    (container: T | null) => {
      if (!container || typeof IntersectionObserver === 'undefined' || !motionAllowed()) return;
      const watched = new Map<Element, HTMLElement[]>();
      const observer = new IntersectionObserver((entries) => {
        let order = 0;
        for (const entry of entries) {
          const targets = watched.get(entry.target) ?? [];
          if (entry.isIntersecting) {
            for (const target of targets) {
              if (target.dataset.reveal === 'shown') continue;
              target.style.setProperty('--lp-i', String(Math.min(order, LANDING_STAGGER_CAP)));
              target.dataset.reveal = 'shown';
              order += 1;
            }
          } else {
            const side = sideOf(entry);
            for (const target of targets) {
              target.dataset.revealFrom = side;
              target.dataset.reveal = 'hidden';
            }
          }
        }
      }, view);
      for (const target of container.querySelectorAll<HTMLElement>('[data-reveal]')) {
        target.dataset.revealFrom = 'below';
        target.dataset.reveal = 'hidden';
        const box = watchedOf(target);
        if (!watched.has(box)) observer.observe(box);
        watched.set(box, [...(watched.get(box) ?? []), target]);
      }
      return () => observer.disconnect();
    },
    [view],
  );
}
