import { useEffect, useState } from 'react';

const navigationType = () => {
  try {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return entry?.type;
  } catch {
    return undefined;
  }
};

let pending = navigationType() === 'reload';

export function useSkipEntranceOnReload(): boolean {
  const [skip] = useState(() => pending);
  useEffect(() => {
    pending = false;
  }, []);
  return skip;
}

export function resetReloadEntranceForTests(value: boolean): void {
  pending = value;
}
