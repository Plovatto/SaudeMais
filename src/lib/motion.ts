export const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

export const MOTION_MS = {
  panel: 150,
  fade: 180,
  base: 200,
  exit: 160,
  popoverExit: 100,
  sheetExit: 200,
  count: 500,
} as const;

export const MOTION_EASE = {
  inOutCubic: 'cubic-bezier(0.645, 0.045, 0.355, 1)',
} as const;

export function motionAllowed(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(MOTION_QUERY).matches;
}
