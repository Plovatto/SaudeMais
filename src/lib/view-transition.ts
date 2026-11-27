import { flushSync } from 'react-dom';
import { motionAllowed } from './motion';

export function withViewTransition(update: () => void): ViewTransition | undefined {
  if (!motionAllowed() || typeof document.startViewTransition !== 'function') {
    update();
    return undefined;
  }
  return document.startViewTransition(() => flushSync(update));
}
