import type { RefCallback } from 'react';
import { useInView } from '@hooks/useInView';
import { usePageVisible } from '@hooks/usePageVisible';

export function useOffscreenPause<T extends Element>(): [RefCallback<T>, boolean] {
  const [view, inView] = useInView<T>();
  const visible = usePageVisible();
  return [view, !inView || !visible];
}
