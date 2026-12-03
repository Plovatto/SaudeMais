import type { Area } from '@constants/areas';
import { cx } from '@lib/cx';

export function RoleLogo({ area, className }: { area: Area; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        'text-on-role bg-role-strong grid size-11 shrink-0 place-items-center rounded-[13px] shadow-[0_6px_14px_-8px_var(--role-glow)]',
        className,
      )}
    >
      <area.icon className="size-[22px]" />
    </span>
  );
}
