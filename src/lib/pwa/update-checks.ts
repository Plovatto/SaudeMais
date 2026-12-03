import { HOUR_MS } from '@lib/date';

export function scheduleUpdateChecks(
  check: () => void,
  intervalMs: number = HOUR_MS,
  target: Document = document,
): () => void {
  const onVisibility = () => {
    if (target.visibilityState === 'visible') check();
  };
  const timer = setInterval(check, intervalMs);
  target.addEventListener('visibilitychange', onVisibility);
  return () => {
    clearInterval(timer);
    target.removeEventListener('visibilitychange', onVisibility);
  };
}
