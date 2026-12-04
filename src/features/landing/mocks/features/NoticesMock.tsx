import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { featureMock, mockCard } from '../mock-styles';
import { PushNotice } from '../PushNotice';

export function NoticesMock() {
  const { t } = useTranslation('landing');
  const notices = [
    {
      key: 'medicine',
      title: t('features.notices.medicine.title', {
        name: t('mock.patientHome.losartan.name'),
        dose: t('mock.patientHome.losartan.dose'),
      }),
      body: t('features.notices.medicine.body'),
    },
    {
      key: 'appointment',
      title: t('features.notices.appointment.title', { time: t('mock.patientHome.time') }),
      body: t('features.notices.appointment.body', {
        specialty: t('mock.specialty'),
        doctor: t('mock.doctor'),
      }),
    },
  ];
  return (
    <div className={cx(featureMock, 'gap-2 tabular-nums')}>
      <div data-reveal data-motion="mask" className="flex flex-col items-center pb-1.5 text-center">
        <span className="text-text-secondary text-[0.6875rem] font-medium @max-[20rem]:hidden">
          {t('features.notices.date')}
        </span>
        <span className="text-text text-[2rem] leading-none font-semibold tracking-[-0.03em]">
          {t('features.notices.clock')}
        </span>
      </div>
      {notices.map((notice) => (
        <PushNotice
          key={notice.key}
          data-reveal
          title={notice.title}
          body={notice.body}
          className={cx(mockCard, 'p-2.5 pe-3.5')}
        />
      ))}
    </div>
  );
}
