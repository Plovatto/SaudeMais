import { useLayoutEffect, useState } from 'react';
import { navDirection, type AreaPage, type NavDirection } from '@constants/areas';

interface Seen {
  key: string;
  page: AreaPage | undefined;
  direction: NavDirection | undefined;
}

export function useNavDirection(page: AreaPage | undefined, key: string): NavDirection | undefined {
  const [seen, setSeen] = useState<Seen>({ key, page, direction: undefined });
  if (seen.key !== key) setSeen({ key, page, direction: navDirection(seen.page, page) });
  const { direction } = seen;

  useLayoutEffect(() => {
    if (!direction) return;
    const root = document.documentElement;
    root.dataset.navDirection = direction;
    return () => {
      delete root.dataset.navDirection;
    };
  }, [direction, seen.key]);

  return direction;
}
