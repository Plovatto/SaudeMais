export const LANDING_MS = {
  reveal: 700,
  exit: 450,
  stagger: 60,
} as const;

export const LANDING_STAGGER_CAP = 6;

export const LANDING_REVEAL_VIEW: IntersectionObserverInit = { rootMargin: '-8% 0px -12% 0px', threshold: 0 };

export const LANDING_REVEAL_END: IntersectionObserverInit = { rootMargin: '-8% 0px 0px 0px', threshold: 0 };
