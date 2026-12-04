import { useCallback, type RefCallback } from 'react';
import { motionAllowed } from '@lib/motion';
import { LANDING_REVEAL_VIEW, LANDING_STAGGER_CAP } from './landing-motion';

const SCROLL_DRIVEN = 'animation-timeline: view()';

const scrollDriven = () =>
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports(SCROLL_DRIVEN);

const siblingOrder = (target: HTMLElement) => {
  const siblings = [...(target.parentElement?.children ?? [])].filter((node) =>
    node.hasAttribute('data-reveal'),
  );
  return Math.min(Math.max(siblings.indexOf(target), 0), LANDING_STAGGER_CAP);
};

export function useScrollReveal<T extends HTMLElement>(): RefCallback<T> {
  return useCallback((container: T | null) => {
    if (!container || !motionAllowed()) return;
    if (scrollDriven()) {
      container.querySelectorAll<HTMLElement>('[data-reveal]').forEach((target) => {
        target.style.setProperty('--lp-i', String(siblingOrder(target)));
      });
      return;
    }
    if (typeof IntersectionObserver === 'undefined') return;
    const pending = new Set<HTMLElement>();
    const watched = new Map<Element, HTMLElement[]>();
    const watchedOf = (target: HTMLElement): Element =>
      target.hasAttribute('data-reveal-title') ? (target.parentElement ?? target) : target;
    const reveal = (target: HTMLElement, order: number) => {
      target.style.setProperty('--lp-i', String(order));
      target.dataset.reveal = 'shown';
      pending.delete(target);
      const box = watchedOf(target);
      const left = (watched.get(box) ?? []).filter((other) => other !== target);
      if (left.length > 0) watched.set(box, left);
      else {
        watched.delete(box);
        observer.unobserve(box);
      }
    };
    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .flatMap((entry) => [...(watched.get(entry.target) ?? [])])
        .forEach((target, index) => reveal(target, Math.min(index, LANDING_STAGGER_CAP)));
      pending.forEach((target) => {
        if (target.getBoundingClientRect().bottom <= 0) reveal(target, 0);
      });
    }, LANDING_REVEAL_VIEW);
    container.querySelectorAll<HTMLElement>('[data-reveal]').forEach((target) => {
      if (target.getBoundingClientRect().top < window.innerHeight) return;
      target.dataset.reveal = 'hidden';
      pending.add(target);
      const box = watchedOf(target);
      watched.set(box, [...(watched.get(box) ?? []), target]);
      observer.observe(box);
    });
    return () => observer.disconnect();
  }, []);
}
