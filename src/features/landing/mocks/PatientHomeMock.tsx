import { useTranslation } from 'react-i18next';
import { LuFlaskConical } from 'react-icons/lu';
import { Logo } from '@components/layout/Logo';
import { Avatar, StatusChip } from '@components/ui';
import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { firstName } from '@lib/initials';
import { MedicineRow } from './MedicineRow';
import { MockNav } from './MockNav';
import { NextVisitCard } from './NextVisitCard';
import { mockCard, mockLabel, mockWide } from './mock-styles';

const MEDICINES = [
  { key: 'losartan', taken: true },
  { key: 'atorvastatin', taken: false },
] as const;

export function PatientHomeMock({ className }: { className?: string }) {
  const { t } = useTranslation('landing');
  const patient = t('mock.patient');
  return (
    <div data-role="patient" className={cx('bg-canvas text-text @container flex h-full flex-col', className)}>
      <div
        data-lp-rows
        data-cascade
        className={cx('flex min-h-0 flex-1 flex-col gap-3 px-4 pt-1 pb-3', mockWide.grid)}
      >
        <div className={cx('flex items-center justify-between', mockWide.hidden)}>
          <span data-lp-heart className="relative inline-grid place-items-center">
            <span
              data-lp-heart-ring
              className="border-role absolute inset-0 rounded-full border-2 opacity-0"
            />
            <Logo className="text-role-strong w-7" />
          </span>
          <Avatar name={patient} role="patient" size="sm" />
        </div>
        <p className={cx('text-xl leading-tight font-bold tracking-[-0.02em]', mockWide.full)}>
          {t('mock.patientHome.greeting', { name: firstName(patient) })}
        </p>
        <NextVisitCard />
        <div className={cx(mockCard, 'flex flex-col gap-2.5 p-3.5')}>
          <span className={mockLabel}>{t('mock.patientHome.medicines')}</span>
          <ul className="flex flex-col gap-2">
            {MEDICINES.map(({ key, taken }) => (
              <MedicineRow key={key} medicine={key} taken={taken} />
            ))}
          </ul>
        </div>
        <div className={cx(mockCard, 'flex items-center gap-3 p-3.5', mockWide.full)}>
          <span className={cx(softTones.info, 'rounded-tile grid size-9 shrink-0 place-items-center')}>
            <LuFlaskConical aria-hidden className="size-[1.125rem]" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-center justify-between gap-2">
              <span className={mockLabel}>{t('mock.patientHome.exams')}</span>
              <StatusChip tone="info">{t('mock.patientHome.available')}</StatusChip>
            </span>
            <span className="text-[0.8125rem] leading-tight font-semibold">{t('mock.bloodCount')}</span>
          </span>
        </div>
      </div>
      <MockNav className={mockWide.hidden} />
    </div>
  );
}
