import { useState } from 'react';

export function useSettledKey(key: string, settled: boolean): string {
  const [shown, setShown] = useState(key);
  if (settled && shown !== key) setShown(key);
  return settled ? key : shown;
}
