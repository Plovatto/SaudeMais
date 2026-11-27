export const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

export const MOTION_MS = {
  base: 200,
  exit: 160,
  popoverExit: 100,
  sheetExit: 200,
  count: 500,
} as const;

export function motionAllowed(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(MOTION_QUERY).matches;
}
