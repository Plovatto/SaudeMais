import { cx } from '@lib/cx';

export const dockTab = (active: boolean) =>
  cx(
    'pressable:scale-95 relative flex min-h-12 w-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold transition-[color,scale] duration-(--duration-fast)',
    active ? 'text-role-text [&_svg]:text-role-strong dark:[&_svg]:text-role-text' : 'text-text-muted',
  );
