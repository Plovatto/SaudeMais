import { useTranslation } from 'react-i18next';
import { IdentityGate } from '@components/booking-form/IdentityGate';
import { useBookedRedirect } from '@components/booking-form/useBookedRedirect';
import { AppointmentForm } from './AppointmentForm';

export function BookAppointmentPage() {
  const { t } = useTranslation('booking');
  const onBooked = useBookedRedirect(() => t('appointment.booked'));
  return (
    <IdentityGate title={t('appointment.title')}>
      <AppointmentForm onBooked={onBooked} />
    </IdentityGate>
  );
}
