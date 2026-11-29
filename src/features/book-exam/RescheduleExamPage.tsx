import { useTranslation } from 'react-i18next';
import { LuFlaskConical } from 'react-icons/lu';
import { ReschedulePage } from '@components/booking-form/ReschedulePage';
import { queryKeys } from '@lib/query-keys';
import { examApi, type ExamBooking } from './exam-api';
import { preparationText } from './preparation';

export function RescheduleExamPage() {
  const { t } = useTranslation('booking', { keyPrefix: 'exam.reschedule' });
  return (
    <ReschedulePage<ExamBooking>
      kind="exam"
      load={examApi.detail}
      actionsOf={({ actions }) => actions}
      formLabel={t('formLabel')}
      confirmNote={t('confirmNote')}
      bookedMessage={t('booked')}
      emptyNote={t('empty')}
      details={({ examType, unit }) => ({
        icon: <LuFlaskConical />,
        kindLabel: t('kind'),
        title: examType.name,
        subtitle: preparationText(examType.preparationNotes),
        unitName: unit.name,
        unitAddress: unit.address,
        changeHint: t('changeHint'),
        calendarHint: t('calendarHint', { unit: unit.name }),
      })}
      availability={({ id, examType, unit }) => ({
        queryKey: queryKeys.booking.examAvailability(unit.id, examType.id, id),
        load: (signal, page) => examApi.availability(unit.id, examType.id, page, signal, id),
      })}
      reschedule={examApi.reschedule}
    />
  );
}
