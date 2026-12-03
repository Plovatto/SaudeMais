import { useCallback, type RefCallback } from 'react';
import { motionAllowed } from '@lib/motion';
import { LANDING_REVEAL_VIEW, LANDING_STAGGER_CAP } from './landing-motion';

export function useScrollReveal<T extends HTMLElement>(): RefCallback<T> {
  return useCallback((container: T | null) => {
    if (!container || typeof IntersectionObserver === 'undefined' || !motionAllowed()) return;
    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, index) => {
          const target = entry.target as HTMLElement;
          target.style.setProperty('--lp-i', String(Math.min(index, LANDING_STAGGER_CAP)));
          target.dataset.reveal = 'shown';
          observer.unobserve(target);
        });
    }, LANDING_REVEAL_VIEW);
    container.querySelectorAll<HTMLElement>('[data-reveal]').forEach((target) => {
      if (target.getBoundingClientRect().top < window.innerHeight) return;
      target.dataset.reveal = 'hidden';
      observer.observe(target);
    });
    return () => observer.disconnect();
  }, []);
}
