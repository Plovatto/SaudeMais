import type { ReactNode } from 'react';

export const TRACK_LIST = 'grid lg:grid-cols-3 lg:gap-x-8';

export const TRACK_ITEM =
  'relative grid grid-cols-[2.5rem_minmax(0,1fr)] content-start gap-x-4 pb-12 last:pb-0 lg:grid-cols-1 lg:gap-y-6 lg:pb-0';

export function TrackSegment({ children }: { children?: ReactNode }) {
  return (
    <span
      aria-hidden
      data-lp-segment
      className="bg-border absolute start-5 top-5 h-full w-px [container-type:size] lg:h-px lg:w-[calc(100%+2rem)]"
    >
      {children}
    </span>
  );
}
