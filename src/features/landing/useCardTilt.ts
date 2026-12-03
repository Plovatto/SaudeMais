import { useCallback, type RefCallback } from 'react';
import { motionAllowed } from '@lib/motion';
import { FINE_POINTER_QUERY } from './landing-motion';

const tiltAllowed = () => motionAllowed() && window.matchMedia(FINE_POINTER_QUERY).matches;

export function useCardTilt<T extends HTMLElement>(): RefCallback<T> {
  return useCallback((node: T | null) => {
    if (!node || !tiltAllowed()) return;
    let frame = 0;
    let latest: PointerEvent | undefined;

    const write = () => {
      frame = 0;
      if (!latest) return;
      const rect = node.getBoundingClientRect();
      const x = latest.clientX - rect.left;
      const y = latest.clientY - rect.top;
      node.style.setProperty('--lp-mx', `${x}px`);
      node.style.setProperty('--lp-my', `${y}px`);
      node.style.setProperty('--lp-rx', String((0.5 - y / rect.height) * 2));
      node.style.setProperty('--lp-ry', String((x / rect.width - 0.5) * 2));
    };
    const onMove = (event: PointerEvent) => {
      latest = event;
      node.dataset.tilting = '';
      if (!frame) frame = requestAnimationFrame(write);
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      latest = undefined;
      delete node.dataset.tilting;
      node.style.setProperty('--lp-rx', '0');
      node.style.setProperty('--lp-ry', '0');
    };

    node.addEventListener('pointermove', onMove);
    node.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerleave', onLeave);
    };
  }, []);
}
