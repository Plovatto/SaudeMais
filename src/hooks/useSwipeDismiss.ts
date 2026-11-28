import { useRef, type PointerEvent } from 'react';
import { MOTION_EASE, MOTION_MS, motionAllowed } from '@lib/motion';

export const SWIPE_DISTANCE = 80;
export const SWIPE_SPEED = 0.5;
export const FLICK_DISTANCE = 24;

interface Drag {
  id: number;
  x: number;
  at: number;
  dx: number;
}

export function useSwipeDismiss(onDismiss: () => void) {
  const drag = useRef<Drag | null>(null);
  const gone = useRef(false);

  const settle = (element: HTMLElement, dx: number, leave: boolean) => {
    if (leave) gone.current = true;
    element.style.transform = '';
    element.style.opacity = '';
    const width = element.offsetWidth || SWIPE_DISTANCE * 4;
    const to = leave ? Math.sign(dx) * width : 0;
    if (!motionAllowed() || typeof element.animate !== 'function') {
      if (leave) onDismiss();
      return;
    }
    const animation = element.animate(
      [
        { transform: `translateX(${dx}px)`, opacity: 1 - Math.min(Math.abs(dx) / width, 1) },
        { transform: `translateX(${to}px)`, opacity: leave ? 0 : 1 },
      ],
      {
        duration: leave ? MOTION_MS.baseExit : MOTION_MS.base,
        easing: MOTION_EASE.out,
        fill: leave ? 'forwards' : 'none',
      },
    );
    if (leave) animation.finished.then(onDismiss, onDismiss);
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (gone.current || event.button !== 0 || (event.target as Element).closest('button, a')) return;
    drag.current = { id: event.pointerId, x: event.clientX, at: event.timeStamp, dx: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    current.dx = event.clientX - current.x;
    const element = event.currentTarget;
    element.style.transform = `translateX(${current.dx}px)`;
    element.style.opacity = String(1 - Math.min(Math.abs(current.dx) / (element.offsetWidth || 1), 1));
  };

  const onPointerEnd = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    drag.current = null;
    if (current.dx === 0) return;
    const speed = Math.abs(current.dx) / Math.max(event.timeStamp - current.at, 1);
    const leave =
      event.type === 'pointerup' &&
      (Math.abs(current.dx) > SWIPE_DISTANCE ||
        (Math.abs(current.dx) > FLICK_DISTANCE && speed > SWIPE_SPEED));
    settle(event.currentTarget, current.dx, leave);
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };
}
