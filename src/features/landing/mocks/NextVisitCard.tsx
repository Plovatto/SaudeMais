import { useTranslation } from 'react-i18next';
import { LuCalendarDays } from 'react-icons/lu';
import { Avatar, StatusChip } from '@components/ui';
import { cx } from '@lib/cx';
import { mockCard, mockLabel } from './mock-styles';

export function NextVisitCard({ className }: { className?: string }) {
  const { t } = useTranslation('landing');
  const doctor = t('mock.doctor');
  return (
    <div className={cx(mockCard, 'flex flex-col gap-2.5 p-3.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className={mockLabel}>{t('mock.patientHome.next')}</span>
        <StatusChip tone="success">{t('mock.patientHome.confirmed')}</StatusChip>
      </div>
      <div className="flex items-center gap-2.5">
        <Avatar name={doctor} role="doctor" size="sm" />
        <span className="flex min-w-0 flex-col">
          <span className="text-[0.9375rem] leading-tight font-bold">{t('mock.specialty')}</span>
          <span className="text-text-secondary text-xs">{doctor}</span>
        </span>
      </div>
      <div className="bg-role-soft text-role-text rounded-tile flex items-center gap-2 px-3 py-2 text-[0.8125rem] font-semibold tabular-nums">
        <LuCalendarDays aria-hidden className="size-4 shrink-0" />
        <span>{t('mock.patientHome.day')}</span>
        <span aria-hidden className="size-1 rounded-full bg-current opacity-50" />
        <span>{t('mock.patientHome.time')}</span>
      </div>
    </div>
  );
}
