import { useCallback, useEffect, useState } from 'react';

export function useCopy(confirmMs: number) {
  const [copied, setCopied] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => {
      setCopied(false);
      setRestored(true);
    }, confirmMs);
    return () => window.clearTimeout(timer);
  }, [copied, confirmMs]);

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  const clear = useCallback(() => setCopied(false), []);

  const reset = useCallback(() => {
    setCopied(false);
    setRestored(false);
  }, []);

  return { copied, restored, copy, clear, reset };
}
