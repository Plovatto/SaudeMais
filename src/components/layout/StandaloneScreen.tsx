import type { ReactNode } from 'react';
import { DEFAULT_ROLE } from '@constants/areas';
import { revealOnMount } from '@lib/reveal-tree';
import { MainContent } from './MainContent';
import { RoleSurface } from './RoleSurface';

const revealScreen = revealOnMount();

export function StandaloneScreen({ children }: { children: ReactNode }) {
  return (
    <RoleSurface role={DEFAULT_ROLE}>
      <div ref={revealScreen} className="contents">
        <MainContent className="motion-safe:animate-page-in px-4">{children}</MainContent>
      </div>
    </RoleSurface>
  );
}
