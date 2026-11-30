import { useTranslation } from 'react-i18next';
import { IdentityGate } from '@components/booking-form/IdentityGate';
import { useBookedRedirect } from '@components/booking-form/useBookedRedirect';
import type { ExamBooking } from './exam-api';
import { ExamForm } from './ExamForm';

export function BookExamPage() {
  const { t } = useTranslation('booking');
  const onBooked = useBookedRedirect<ExamBooking>(({ publicCode }) => t('exam.booked', { code: publicCode }));
  return (
    <IdentityGate title={t('exam.title')}>
      <ExamForm onBooked={onBooked} />
    </IdentityGate>
  );
}
