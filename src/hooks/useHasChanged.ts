import { useState } from 'react';

export function useHasChanged<T>(value: T): boolean {
  const [initial] = useState(value);
  const [changed, setChanged] = useState(false);
  if (!changed && !Object.is(initial, value)) setChanged(true);
  return changed || !Object.is(initial, value);
}
