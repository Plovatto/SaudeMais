import { useState } from 'react';

export function useWaited(ready: boolean): boolean {
  const [waited, setWaited] = useState(!ready);
  if (!ready && !waited) setWaited(true);
  return ready && waited;
}
