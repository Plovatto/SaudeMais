import { useEffect, useRef, type ReactNode } from 'react';
import { Reveal as Presence } from '@components/ui/Reveal';
import { cx } from '@lib/cx';
import { motionAllowed } from '@lib/motion';

const FOLD = 0.7;

export function FoldReveal({
  show,
  className,
  children,
}: {
  show: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shownAtStart = useRef(show);

  useEffect(() => {
    if (!show) {
      shownAtStart.current = false;
      return;
    }
    const node = ref.current;
    if (shownAtStart.current || !node) return;
    if (node.getBoundingClientRect().top > window.innerHeight * FOLD) {
      node.scrollIntoView?.({ block: 'start', behavior: motionAllowed() ? 'smooth' : 'auto' });
    }
  }, [show]);

  return (
    <Presence value={show || null}>
      {() => (
        <div ref={ref} className={cx('motion-safe:animate-unfold scroll-mt-4', className)}>
          {children}
        </div>
      )}
    </Presence>
  );
}
