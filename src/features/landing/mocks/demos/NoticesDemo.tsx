import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useFlip } from '@hooks/useFlip';
import { cx } from '@lib/cx';
import { mockCard } from '../mock-styles';
import { PushNotice } from '../PushNotice';
import { DemoFrame } from './DemoFrame';
import { useDemoFrame, type DemoProps } from './useDemoFrame';

const NOTICE_EVERY_MS = 3500;

const STEPS = [700, NOTICE_EVERY_MS, NOTICE_EVERY_MS];

const NEWEST_FIRST = ['medicine', 'appointment'] as const;

export function NoticesDemo({ playing }: DemoProps) {
  const { t } = useTranslation('landing');
  const { frame, lap } = useDemoFrame(STEPS, playing);
  const list = useRef<HTMLUListElement>(null);
  useFlip(list, frame);
  const notices = {
    appointment: {
      title: t('features.notices.appointment.title', { time: t('mock.patientHome.time') }),
      body: t('features.notices.appointment.body', {
        specialty: t('mock.specialty'),
        doctor: t('mock.doctor'),
      }),
    },
    medicine: {
      title: t('features.notices.medicine.title', {
        name: t('mock.patientHome.losartan.name'),
        dose: t('mock.patientHome.losartan.dose'),
      }),
      body: t('features.notices.medicine.body'),
    },
  };
  return (
    <DemoFrame lap={lap} className="gap-4 p-4">
      <div className="flex flex-col items-center pt-1 text-center">
        <span className="text-text-secondary text-xs font-medium">{t('features.notices.date')}</span>
        <span className="text-text text-[2.5rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">
          {t('features.notices.clock')}
        </span>
      </div>
      <ul ref={list} className="flex flex-col gap-2 tabular-nums">
        {NEWEST_FIRST.slice(NEWEST_FIRST.length - frame).map((key) => (
          <li key={key} data-flip data-lp-enter="drop">
            <PushNotice
              title={notices[key].title}
              body={notices[key].body}
              className={cx(mockCard, 'p-3 pe-4')}
            />
          </li>
        ))}
      </ul>
    </DemoFrame>
  );
}
