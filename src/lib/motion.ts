export const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export const MOTION_MS = {
  instant: 100,
  fast: 150,
  base: 220,
  slow: 300,
  fastExit: 120,
  baseExit: 180,
  slowExit: 240,
  spring: 360,
  intro: 600,
  cascade: 560,
  cascadeStep: 60,
} as const;

export const MOTION_SHIFT = {
  sm: 4,
  md: 8,
  lg: 14,
  xl: 24,
} as const;

export const MOTION_BLUR = 4;

export const MOTION_EASE = {
  out: 'cubic-bezier(0.23, 1, 0.32, 1)',
  inOut: 'cubic-bezier(0.77, 0, 0.175, 1)',
  sheet: 'cubic-bezier(0.32, 0.72, 0, 1)',
  spring:
    'linear(0, 0.062, 0.198, 0.356, 0.509, 0.642, 0.75, 0.833, 0.895, 0.938, 0.967, 0.985, 0.996, 1.003, 1.005, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.002, 1.001, 1.001, 1)',
} as const;

export function motionReduced(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function motionAllowed(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(MOTION_QUERY).matches;
}
