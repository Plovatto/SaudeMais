import { useTranslation } from 'react-i18next';
import { LuUserCheck } from 'react-icons/lu';
import { StatusChip } from '@components/ui';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';

export interface AttendanceBadgeProps {
  confirmedAt: string;
  compact?: boolean;
  className?: string;
}

export function AttendanceBadge({ confirmedAt, compact = false, className }: AttendanceBadgeProps) {
  const { t } = useTranslation('attendance');
  const title = t('badge.title', { when: formatDateTime(confirmedAt) });
  return (
    <StatusChip
      tone="success"
      icon={<LuUserCheck />}
      dot={false}
      className={cx('motion-safe:animate-pop', compact && 'max-sm:px-1.5 @max-[460px]:px-1.5', className)}
    >
      {compact ? (
        <>
          <span aria-hidden className="max-sm:hidden @max-[460px]:hidden">
            {t('badge.label')}
          </span>
          <span className="sr-only">{title}</span>
        </>
      ) : (
        <span title={title}>{t('badge.label')}</span>
      )}
    </StatusChip>
  );
}
