import { useCallback, useEffect, useRef, useState } from 'react';
import { MOTION_MS, motionAllowed } from '@lib/motion';

const TYPE_MS = MOTION_MS.intro;
const LAG_MS = MOTION_MS.fast;
const GLOW_MS = MOTION_MS.intro;

const ease = (t: number) => 1 - (1 - t) ** 3;

export interface TypeFillField {
  text: string;
  write: (value: string, done: boolean) => void;
}

export function useTypeFill() {
  const frame = useRef(0);
  const glow = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [filling, setFilling] = useState(false);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(glow.current);
    },
    [],
  );

  const fill = useCallback((fields: readonly TypeFillField[]) => {
    cancelAnimationFrame(frame.current);
    if (!motionAllowed()) {
      fields.forEach((field) => field.write(field.text, true));
      return;
    }
    setFilling(true);
    clearTimeout(glow.current);
    glow.current = setTimeout(() => setFilling(false), GLOW_MS);
    const start = performance.now();
    const settled = fields.map(() => false);
    const tick = (now: number) => {
      let pending = false;
      fields.forEach((field, index) => {
        const progress = Math.min(Math.max((now - start - index * LAG_MS) / TYPE_MS, 0), 1);
        const done = progress === 1;
        if (!done) pending = true;
        if (settled[index]) return;
        settled[index] = done;
        field.write(field.text.slice(0, Math.round(ease(progress) * field.text.length)), done);
      });
      if (pending) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, []);

  return { fill, filling };
}
