import { flushSync } from 'react-dom';
import { MOTION_MS, motionAllowed } from './motion';
let crossfadeTimer: ReturnType<typeof setTimeout> | undefined;

export function crossfadeNextTransition() {
  const root = document.documentElement;
  root.dataset.vtCrossfade = '';
  clearTimeout(crossfadeTimer);
  crossfadeTimer = setTimeout(() => delete root.dataset.vtCrossfade, MOTION_MS.intro);
}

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
