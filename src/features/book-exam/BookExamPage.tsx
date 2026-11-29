import { useTranslation } from 'react-i18next';
import { useBookedRedirect } from '@components/booking-form/useBookedRedirect';
import type { ExamBooking } from './exam-api';
import { ExamForm } from './ExamForm';

export function BookExamPage() {
  const { t } = useTranslation('booking');
  const onBooked = useBookedRedirect<ExamBooking>(({ publicCode }) => t('exam.booked', { code: publicCode }));
  return <ExamForm onBooked={onBooked} />;
}
