import { useEffect, useState } from 'react';

const played = new Set<string>();

export function useEntranceOnce(key: string): boolean {
  const [first] = useState(() => !played.has(key));
  useEffect(() => {
    played.add(key);
  }, [key]);
  return first;
}
