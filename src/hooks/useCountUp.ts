import { useEffect, useRef, useState } from 'react';
import { MOTION_MS, motionAllowed } from '@lib/motion';

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

export function useCountUp(target: number, durationMs: number = MOTION_MS.intro): number {
  const animate = motionAllowed();
  const [shown, setShown] = useState(0);
  const current = useRef(0);
  useEffect(() => {
    if (!animate) return;
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      current.current = Math.round(from + (target - from) * easeOut(progress));
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, target, durationMs]);
  return animate ? shown : target;
}
