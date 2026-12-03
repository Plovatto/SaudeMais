import { useState } from 'react';
import { cascade } from '@lib/cascade';
import { LANDING_DEMO_ROUNDS, LANDING_MS } from '../../landing-motion';
import { useCycle } from '../../useCycle';

export interface DemoProps {
  playing: boolean;
}

export const cycleSteps = (lead: readonly number[], total: number = LANDING_MS.cycleDemo): number[] => [
  ...lead,
  total - lead.reduce((sum, ms) => sum + ms, 0),
];

export function useDemoFrame(steps: readonly number[], playing: boolean): { frame: number; lap: number } {
  const { step } = useCycle(steps, playing, { rounds: LANDING_DEMO_ROUNDS });
  const frame = playing ? step : steps.length - 1;
  const [seen, setSeen] = useState({ frame, lap: 0 });
  if (frame !== seen.frame) setSeen({ frame, lap: frame < seen.frame ? seen.lap + 1 : seen.lap });
  return { frame, lap: seen.lap };
}

export const cascadeOnMount = (node: HTMLElement | null) => (node ? cascade(node) : undefined);
