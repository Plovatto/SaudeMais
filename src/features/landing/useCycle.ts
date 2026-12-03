import { useEffect, useState } from 'react';
import { usePageVisible } from '@hooks/usePageVisible';

type Cycle = { step: number; done: boolean };
type CycleState = Cycle & { laps: number };

const INITIAL: CycleState = { step: 0, done: false, laps: 0 };

export function useCycle(
  steps: readonly number[],
  active: boolean,
  { rounds }: { rounds?: number } = {},
): Cycle {
  const [state, setState] = useState(INITIAL);
  const [wasActive, setWasActive] = useState(active);
  const visible = usePageVisible();
  const count = steps.length;
  const last = Math.max(count - 1, 0);
  const step = Math.min(state.step, last);
  const duration = steps[step] ?? 0;
  const running = active && visible && count > 1 && !state.done;

  if (active !== wasActive) {
    setWasActive(active);
    if (active && state.done) setState(INITIAL);
  }

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setState((previous) => {
        const next = Math.min(previous.step, last) + 1;
        if (next < count) return { ...previous, step: next };
        const laps = previous.laps + 1;
        if (rounds !== undefined && laps >= rounds) return { step: last, done: true, laps };
        return { step: 0, done: false, laps };
      });
    }, duration);
    return () => clearTimeout(timer);
  }, [running, step, duration, count, last, rounds]);

  return { step: count > 1 ? step : 0, done: state.done };
}
