import { SectionCard, type SectionCardProps } from '@components/ui';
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
