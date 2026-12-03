import { useCallback, type RefCallback } from 'react';
import { motionAllowed } from '@lib/motion';
import { LANDING_REVEAL_VIEW, LANDING_STAGGER_CAP } from './landing-motion';

export function useScrollReveal<T extends HTMLElement>(): RefCallback<T> {
  return useCallback((container: T | null) => {
    if (!container || typeof IntersectionObserver === 'undefined' || !motionAllowed()) return;
    const pending = new Set<HTMLElement>();
    const reveal = (target: HTMLElement, order: number) => {
      target.style.setProperty('--lp-i', String(order));
      target.dataset.reveal = 'shown';
      pending.delete(target);
      observer.unobserve(target);
    };
    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, index) => reveal(entry.target as HTMLElement, Math.min(index, LANDING_STAGGER_CAP)));
      pending.forEach((target) => {
        if (target.getBoundingClientRect().bottom <= 0) reveal(target, 0);
      });
    }, LANDING_REVEAL_VIEW);
    container.querySelectorAll<HTMLElement>('[data-reveal]').forEach((target) => {
      if (target.getBoundingClientRect().top < window.innerHeight) return;
      target.dataset.reveal = 'hidden';
      pending.add(target);
      observer.observe(target);
    });
    return () => observer.disconnect();
  }, []);
}
