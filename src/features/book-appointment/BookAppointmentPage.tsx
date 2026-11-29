import { useTranslation } from 'react-i18next';
import { useBookedRedirect } from '@components/booking-form/useBookedRedirect';
import { AppointmentForm } from './AppointmentForm';

export function BookAppointmentPage() {
  const { t } = useTranslation('booking');
  const onBooked = useBookedRedirect(() => t('appointment.booked'));
  return <AppointmentForm onBooked={onBooked} />;
}
