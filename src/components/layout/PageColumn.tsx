import type { ReactNode } from 'react';

export function PageColumn({ children }: { children: ReactNode }) {
  return (
    <div data-page-column className="max-w-page w-full">
      {children}
    </div>
  );
}
