import { useCallback, useRef } from 'react';
import { motionAllowed } from '@lib/motion';

export function useShake() {
  const ref = useRef<HTMLButtonElement>(null);
  const shake = useCallback(() => {
    const element = ref.current;
    if (!element || !motionAllowed()) return;
    element.removeAttribute('data-shake');
    void element.offsetWidth;
    element.setAttribute('data-shake', '');
  }, []);
  return [ref, shake] as const;
}
