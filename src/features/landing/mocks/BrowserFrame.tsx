import type { ReactNode, Ref } from 'react';
import { LuLock } from 'react-icons/lu';
import { Logo } from '@components/layout/Logo';
import { SITE_URL } from '@config/site';
import { AREA_BASES } from '@constants/area-paths';
import type { Role } from '@constants/roles';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { cx } from '@lib/cx';
import { MockNav } from './MockNav';
import { mockSurface } from './mock-styles';

const SITE_HOST = new URL(SITE_URL).host;

const WINDOW_DOTS = ['close', 'minimize', 'zoom'];

interface BrowserFrameProps {
  role: Role;
  bodyRef?: Ref<HTMLDivElement>;
  children: ReactNode;
  className?: string;
}

export function BrowserFrame({ role, bodyRef, children, className }: BrowserFrameProps) {
  const localized = useLocalizedPath();
  return (
    <div
      className={cx(
        mockSurface,
        'rounded-sheet relative flex aspect-[16/11] flex-col overflow-hidden',
        className,
      )}
    >
      <div className="border-border flex h-11 shrink-0 items-center gap-4 border-b px-4">
        <span className="flex gap-1.5">
          {WINDOW_DOTS.map((dot) => (
            <span key={dot} className="bg-border-strong size-2.5 rounded-full" />
          ))}
        </span>
        <span className="bg-canvas text-text-secondary mx-auto flex h-7 w-full max-w-[22rem] items-center justify-center gap-1.5 rounded-full px-3 text-xs">
          <LuLock aria-hidden className="size-3" />
          <span key={role} className="motion-safe:animate-fade truncate">
            {SITE_HOST}
            {localized(AREA_BASES[role])}
          </span>
        </span>
        <span className="w-[2.625rem] shrink-0" />
      </div>
      <div key={role} ref={bodyRef} className="flex min-h-0 flex-1">
        <div
          data-cascade
          className="border-border bg-surface flex w-16 shrink-0 flex-col items-center gap-5 border-e py-4"
        >
          <Logo className="text-role-strong w-7 transition-colors duration-(--duration-slow)" />
          <MockNav role={role} layout="rail" />
        </div>
        <div data-cascade className="bg-canvas flex min-w-0 flex-1 flex-col">
          {children}
        </div>
      </div>
    </div>
  );
}
