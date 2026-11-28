import { useLayoutEffect, useRef } from 'react';

export type NavDirection = 'forward' | 'back' | 'lateral';

export function navDirection(from: number, to: number): NavDirection {
  if (to > from) return 'forward';
  if (to < from) return 'back';
  return 'lateral';
}

export function useNavDirection(page: string, depth: number) {
  const previous = useRef(depth);
  useLayoutEffect(() => {
    document.documentElement.dataset.nav = navDirection(previous.current, depth);
    previous.current = depth;
  }, [page, depth]);
}
