import { flushSync } from 'react-dom';
import { MOTION_MS, motionAllowed } from './motion';
let crossfadeTimer: ReturnType<typeof setTimeout> | undefined;

export function crossfadeNextTransition() {
  const root = document.documentElement;
  root.dataset.vtCrossfade = '';
  clearTimeout(crossfadeTimer);
  crossfadeTimer = setTimeout(() => delete root.dataset.vtCrossfade, MOTION_MS.intro);
}

export function withViewTransition(update: () => void): ViewTransition | undefined {
  if (!motionAllowed() || typeof document.startViewTransition !== 'function') {
    update();
    return undefined;
  }
  return document.startViewTransition(() => flushSync(update));
}
