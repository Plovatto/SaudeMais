import type { Location } from 'react-router';

export const pageWasReloaded = (): boolean =>
  typeof performance?.getEntriesByType === 'function' &&
  performance
    .getEntriesByType('navigation')
    .some((entry) => (entry as PerformanceNavigationTiming).type === 'reload');

export const pageLoadId = (): string => String(Math.round(performance.timeOrigin));

export function createScrollKey(reloaded: boolean, loadId: string): (location: Location) => string {
  let first: string | undefined;
  return (location) => {
    first ??= location.key;
    return reloaded && location.key === first ? `${location.key}:${loadId}` : location.key;
  };
}
