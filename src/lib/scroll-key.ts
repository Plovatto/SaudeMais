import type { Location } from 'react-router';

export const pageWasReloaded = (): boolean =>
  typeof performance?.getEntriesByType === 'function' &&
  performance.getEntriesByType('navigation').some((entry) => (entry as PerformanceNavigationTiming).type === 'reload');

export function createScrollKey(reloaded: boolean): (location: Location) => string {
  let first: string | undefined;
  return (location) => {
    first ??= location.key;
    return reloaded && location.key === first ? `${location.key}:reloaded` : location.key;
  };
}
