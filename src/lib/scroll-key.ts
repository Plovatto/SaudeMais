const SCROLL_POSITIONS = 'react-router-scroll-positions';

export const pageWasReloaded = (): boolean =>
  typeof performance?.getEntriesByType === 'function' &&
  performance
    .getEntriesByType('navigation')
    .some((entry) => (entry as PerformanceNavigationTiming).type === 'reload');

function historyKey(): string | undefined {
  const state: unknown = window.history.state;
  if (!state || typeof state !== 'object' || !('key' in state)) return undefined;
  return typeof state.key === 'string' ? state.key : undefined;
}

export function forgetReloadedScroll(reloaded: boolean = pageWasReloaded()): void {
  const key = historyKey();
  if (!reloaded || !key) return;
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(SCROLL_POSITIONS) ?? '{}');
    if (!saved || typeof saved !== 'object' || !(key in saved)) return;
    const kept = Object.fromEntries(Object.entries(saved).filter(([name]) => name !== key));
    sessionStorage.setItem(SCROLL_POSITIONS, JSON.stringify(kept));
  } catch {
    return;
  }
}
