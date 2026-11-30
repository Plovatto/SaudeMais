import type { Area } from '@constants/areas';
import { cx } from '@lib/cx';

export function RoleLogo({ area, className }: { area: Area; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        'text-on-role grid size-11 shrink-0 place-items-center rounded-[13px]',
        area.role === 'admin'
          ? 'bg-role-strong shadow-[0_6px_14px_-8px_var(--role-glow)]'
          : 'bg-role dark:bg-role-strong shadow-[0_6px_14px_-8px_var(--role)] dark:shadow-[0_6px_14px_-8px_var(--role-glow)]',
        className,
      )}
    >
      <area.icon className="size-[22px]" />
    </span>
  );
}
