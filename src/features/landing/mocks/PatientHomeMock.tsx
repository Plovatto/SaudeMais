import { useTranslation } from 'react-i18next';
import { LuCalendarDays, LuFlaskConical, LuHouse, LuUserRound } from 'react-icons/lu';
import { Logo } from '@components/layout/Logo';
import { Avatar, CheckMark, StatusChip } from '@components/ui';
import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { firstName } from '@lib/initials';
import { mockCard, mockLabel } from './mock-styles';

const MEDICINES = [
  { key: 'losartan', taken: true },
  { key: 'atorvastatin', taken: false },
] as const;

const DOCK = [
  { key: 'home', Icon: LuHouse },
  { key: 'agenda', Icon: LuCalendarDays },
  { key: 'exams', Icon: LuFlaskConical },
  { key: 'profile', Icon: LuUserRound },
];

export function PatientHomeMock({ className }: { className?: string }) {
  const { t } = useTranslation('landing');
  const patient = t('mock.patient');
  const doctor = t('mock.doctor');
  return (
    <div data-role="patient" className={cx('bg-canvas text-text flex h-full flex-col', className)}>
      <div data-lp-rows className="flex min-h-0 flex-1 flex-col gap-3 px-4 pt-1 pb-3">
        <div className="flex items-center justify-between">
          <span data-lp-heart className="relative inline-grid place-items-center">
            <span
              data-lp-heart-ring
              className="border-role absolute inset-0 rounded-full border-2 opacity-0"
            />
            <Logo className="text-role-strong w-7" />
          </span>
          <Avatar name={patient} role="patient" size="sm" />
        </div>
        <p className="text-xl leading-tight font-bold tracking-[-0.02em]">
          {t('mock.patientHome.greeting', { name: firstName(patient) })}
        </p>
        <div className={cx(mockCard, 'flex flex-col gap-2.5 p-3.5')}>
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
        <div className={cx(mockCard, 'flex flex-col gap-2.5 p-3.5')}>
          <span className={mockLabel}>{t('mock.patientHome.medicines')}</span>
          <ul className="flex flex-col gap-2">
            {MEDICINES.map(({ key, taken }) => (
              <li key={key} className="flex items-center gap-2.5">
                <span
                  className={cx(
                    'grid size-6 shrink-0 place-items-center rounded-full',
                    taken ? softTones.success : 'border-border-strong border-2',
                  )}
                >
                  {taken && <CheckMark className="size-3.5" />}
                </span>
                <span className="min-w-0 flex-1 text-[0.8125rem] font-semibold">
                  {t(`mock.patientHome.${key}.name`)}{' '}
                  <span className="text-text-secondary font-medium tabular-nums">
                    {t(`mock.patientHome.${key}.dose`)}
                  </span>
                </span>
                <span className="text-text-secondary text-xs tabular-nums">
                  {t(`mock.patientHome.${key}.time`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className={cx(mockCard, 'flex items-center gap-3 p-3.5')}>
          <span className={cx(softTones.info, 'rounded-tile grid size-9 shrink-0 place-items-center')}>
            <LuFlaskConical aria-hidden className="size-[1.125rem]" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={mockLabel}>{t('mock.patientHome.exams')}</span>
            <span className="truncate text-[0.8125rem] font-semibold">{t('mock.bloodCount')}</span>
          </span>
          <StatusChip tone="info">{t('mock.patientHome.available')}</StatusChip>
        </div>
      </div>
      <div className="border-border bg-surface flex shrink-0 justify-around border-t px-4 pt-2.5 pb-6">
        {DOCK.map(({ key, Icon }, index) => (
          <span
            key={key}
            className={cx(
              'grid size-9 place-items-center rounded-full',
              index === 0 ? 'bg-role-soft text-role-strong' : 'text-text-muted',
            )}
          >
            <Icon aria-hidden className="size-5" />
          </span>
        ))}
      </div>
    </div>
  );
}
