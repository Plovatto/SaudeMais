import { flushSync } from 'react-dom';
import { motionAllowed } from './motion';

const CROSSFADE_MS = 900;
let crossfadeTimer: ReturnType<typeof setTimeout> | undefined;

export function crossfadeNextTransition() {
  const root = document.documentElement;
  root.dataset.vtCrossfade = '';
  clearTimeout(crossfadeTimer);
  crossfadeTimer = setTimeout(() => delete root.dataset.vtCrossfade, CROSSFADE_MS);
}

export function withViewTransition(update: () => void): ViewTransition | undefined {
  if (!motionAllowed() || typeof document.startViewTransition !== 'function') {
    update();
    return undefined;
  }
  return document.startViewTransition(() => flushSync(update));
}
