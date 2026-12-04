import { useTranslation } from 'react-i18next';
import { LuBadgeCheck, LuBellRing } from 'react-icons/lu';
import { cx } from '@lib/cx';
import { MedicineRow, type MockMedicine } from '../MedicineRow';
import { featureMock, mockCard, mockLabel } from '../mock-styles';

const MEDICINES: readonly { medicine: MockMedicine; taken: boolean }[] = [
  { medicine: 'losartan', taken: true },
  { medicine: 'atorvastatin', taken: false },
];

export function PrescriptionMock() {
  const { t } = useTranslation('landing');
  return (
    <div className={cx(featureMock, mockCard, 'gap-3.5 p-4')}>
      <div data-reveal className="flex flex-col gap-1">
        <span className={mockLabel}>{t('mock.patientHome.medicines')}</span>
        <span className="text-success-text flex items-center gap-1.5 text-xs font-semibold">
          <LuBadgeCheck aria-hidden className="size-4 shrink-0" />
          <span className="truncate">{t('features.prescription.from', { doctor: t('mock.doctor') })}</span>
        </span>
      </div>
      <ul className="flex flex-col gap-2.5">
        {MEDICINES.map(({ medicine, taken }) => (
          <MedicineRow key={medicine} medicine={medicine} taken={taken} data-reveal data-motion="slide" />
        ))}
      </ul>
      <span
        data-reveal
        className="border-border text-role-text flex items-center gap-1.5 border-t pt-3 text-xs font-semibold"
      >
        <LuBellRing aria-hidden className="size-4 shrink-0" />
        {t('features.prescription.reminders')}
      </span>
    </div>
  );
}
