import type { ReactNode } from 'react';
import { LuPlus } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { Button } from './Button';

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
