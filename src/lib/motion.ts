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
  outQuint: 'cubic-bezier(0.23, 1, 0.32, 1)',
  spring:
    'linear(0, 0.0419, 0.1434, 0.2749, 0.4153, 0.5505, 0.6717, 0.7746, 0.8578, 0.922, 0.9689, 1.0013, 1.0219, 1.0333, 1.0379, 1.038, 1.035, 1.0304, 1.0251, 1.0197, 1.0148, 1.0105, 1.0069, 1.0041, 1.002, 1.0005, 0.9995, 0.9989, 0.9986, 0.9985, 0.9986, 0.9987, 1)',
  snappy:
    'linear(0, 0.0572, 0.186, 0.3402, 0.492, 0.6269, 0.7385, 0.826, 0.8914, 0.938, 0.9696, 0.9899, 1.0019, 1.0082, 1.0107, 1.011, 1.01, 1.0084, 1.0067, 1.0051, 1.0037, 1.0025, 1.0016, 1.001, 1.0005, 1.0002, 1.0001, 0.9999, 0.9999, 0.9999, 0.9999, 0.9999, 1)',
} as const;

export function motionAllowed(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(MOTION_QUERY).matches;
}
