import type { ReactNode } from 'react';
import { LuPlus } from 'react-icons/lu';
import { Button, SectionCard, type SectionCardProps } from '@components/ui';
import { cx } from '@lib/cx';

export const actionRow = 'flex-wrap gap-x-3.5 gap-y-2 px-4 py-3.5 lg:px-5';

export const rowActions = 'flex items-center gap-2 max-sm:basis-full max-sm:ps-[50px]';

export function SettingsCard({ flush = true, className, ...props }: SectionCardProps) {
  return (
    <SectionCard
      flush={flush}
      tabIndex={-1}
      className={cx(
        'scroll-mt-[calc(84px+env(safe-area-inset-top))] focus:outline-none lg:scroll-mt-4',
        className,
      )}
      {...props}
    />
  );
}

export function CardAddButton({
  label,
  compact = false,
  icon = <LuPlus />,
  onClick,
}: {
  label: string;
  compact?: boolean;
  icon?: ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      variant="secondary"
      size="sm"
      icon={icon}
      aria-label={compact ? label : undefined}
      className={cx(compact && 'max-sm:w-10 max-sm:px-0')}
      onClick={onClick}
    >
      <span className={cx(compact && 'max-sm:hidden')}>{label}</span>
    </Button>
  );
}
