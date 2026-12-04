import { useTranslation } from 'react-i18next';
import { Avatar } from '@components/ui';
import { firstName } from '@lib/initials';
import { featureMock } from '../mock-styles';
import { NextVisitCard } from '../NextVisitCard';

export function PatientViewMock() {
  const { t } = useTranslation('landing');
  const patient = t('mock.patient');
  return (
    <div className={featureMock}>
      <div data-reveal className="flex items-center gap-2.5 px-1">
        <Avatar name={patient} role="patient" size="sm" />
        <span className="min-w-0 truncate text-sm font-semibold">
          {t('audiences.patient.booked', { name: firstName(patient), specialty: t('mock.specialty') })}
        </span>
      </div>
      <div data-reveal>
        <NextVisitCard />
      </div>
    </div>
  );
}
