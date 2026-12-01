import { useEffect, useState, type RefObject } from 'react';

export function useScrolledPast(ref: RefObject<HTMLElement | null>, active = true): boolean {
  const [past, setPast] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!active || !node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      setPast(false);
    };
  }, [ref, active]);

  return past;
}
