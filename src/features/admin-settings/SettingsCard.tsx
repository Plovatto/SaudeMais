import { LuPlus } from 'react-icons/lu';
import { Button, SectionCard, type SectionCardProps } from '@components/ui';
import { cx } from '@lib/cx';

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
  onClick,
}: {
  label: string;
  compact?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="secondary"
      size="sm"
      icon={<LuPlus />}
      aria-label={compact ? label : undefined}
      className={cx(compact && 'max-sm:w-10 max-sm:px-0')}
      onClick={onClick}
    >
      <span className={cx(compact && 'max-sm:hidden')}>{label}</span>
    </Button>
  );
}
