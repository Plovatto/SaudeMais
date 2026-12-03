import { flushSync } from 'react-dom';
import { MOTION_MS, motionAllowed } from './motion';
const flagTimers = new Map<string, ReturnType<typeof setTimeout>>();

function flagNextTransition(flag: string, duration: number = MOTION_MS.intro) {
  const root = document.documentElement;
  root.dataset[flag] = '';
  clearTimeout(flagTimers.get(flag));
  flagTimers.set(
    flag,
    setTimeout(() => delete root.dataset[flag], duration),
  );
}

export const crossfadeNextTransition = () => flagNextTransition('vtCrossfade');

const LANGUAGE_TRANSITION_MS = 900;

export const languageNextTransition = () => flagNextTransition('vtLanguage', LANGUAGE_TRANSITION_MS);

const TRANSITION_PSEUDO = '::view-transition';

function finishTransitionAnimations() {
  document.getAnimations?.().forEach((animation) => {
    const pseudo = (animation.effect as KeyframeEffect | null)?.pseudoElement;
    if (pseudo?.startsWith(TRANSITION_PSEUDO)) animation.finish();
  });
}

export function endViewTransition() {
  const deadline = performance.now() + MOTION_MS.intro;
  const settle = () => {
    finishTransitionAnimations();
    if (performance.now() < deadline) requestAnimationFrame(settle);
  };
  settle();
}

export function withViewTransition(update: () => void): ViewTransition | undefined {
  if (!motionAllowed() || typeof document.startViewTransition !== 'function') {
    update();
    return undefined;
  }
  return document.startViewTransition(() => flushSync(update));
}
