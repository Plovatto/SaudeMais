export const LANDING_MS = {
  reveal: 900,
  revealMove: 1100,
  device: 1400,
  draw: 1600,
  stagger: 80,
  staggerItem: 90,
  cycleTabs: 7000,
  cycleDemo: 6000,
} as const;

export const LANDING_STAGGER_CAP = 5;

export const LANDING_DEMO_ROUNDS = 2;

export const LANDING_DEMO_VIEW = { threshold: 0.4 } as const;

export const LANDING_REVEAL_VIEW = { threshold: 0.12, rootMargin: '0px 0px -10% 0px' } as const;

export const LANDING_REVEAL_ONCE = { ...LANDING_REVEAL_VIEW, once: true } as const;

export const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

export const LANDING_ENTRANCE_KEY = 'landing';
