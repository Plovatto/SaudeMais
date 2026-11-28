import { useEffect, useState } from 'react';
import { MOTION_MS, motionAllowed } from '@lib/motion';

export const COUNT_UP_MS = MOTION_MS.count;

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

interface Run {
  from: number;
  to: number;
}

export function useCountUp(target: number, duration = COUNT_UP_MS): number {
  const [animate] = useState(motionAllowed);
  const [run, setRun] = useState<Run>({ from: animate ? 0 : target, to: target });
  const [progress, setProgress] = useState(animate ? 0 : 1);
  const current = progress >= 1 ? run.to : run.from + (run.to - run.from) * easeOut(progress);

  if (!Object.is(run.to, target)) {
    setRun({ from: animate ? current : target, to: target });
    setProgress(animate ? 0 : 1);
  }

  useEffect(() => {
    if (!animate) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const next = Math.min((now - start) / duration, 1);
      setProgress(next);
      if (next < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, duration, run]);

  if (progress >= 1) return run.to;
  return Number.isInteger(run.to) ? Math.round(current) : current;
}
