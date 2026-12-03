import { useEffect } from 'react';
import { clearAppBadge } from '@lib/pwa/badge';

export function useClearAppBadge(): void {
  useEffect(() => {
    const clear = () => {
      if (document.visibilityState === 'visible') void clearAppBadge();
    };
    clear();
    document.addEventListener('visibilitychange', clear);
    return () => document.removeEventListener('visibilitychange', clear);
  }, []);
}
