import { useQueryClient } from '@tanstack/react-query';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { BookingSummary } from '@components/bookings/BookingSummary';
import { CancelBookingDialog } from '@components/bookings/CancelBookingDialog';
import { FormAlert } from '@components/ui';
import { cancelAppointment, cancelExam } from '@lib/api/cancel-api';
import type { PatientBooking } from '@lib/api/models';
import { refreshPatientBookings } from '@lib/refresh-patient-bookings';

export interface CancelDialogProps {
  booking: PatientBooking | null;
  onClose: () => void;
  fallbackFocus: RefObject<HTMLElement | null>;
}

export function CancelDialog({ booking, onClose, fallbackFocus }: CancelDialogProps) {
  const { t } = useTranslation('bookings');
  const queryClient = useQueryClient();
  const exam = booking?.kind === 'exam';
  const refresh = () => refreshPatientBookings(queryClient);

  return (
    <CancelBookingDialog
      target={booking}
      title={t(exam ? 'cancel.titleExam' : 'cancel.titleAppointment')}
      summary={t('cancel.summary')}
      details={booking && <BookingSummary booking={booking} />}
      reason={exam ? 'none' : 'optional'}
      cancel={exam ? cancelExam : cancelAppointment}
      warning={
        booking?.actions.lateCancellation && (
          <FormAlert tone="warning" role="note">
            {t('cancel.late')}
          </FormAlert>
        )
      }
      refresh={refresh}
      onClose={onClose}
      fallbackFocus={fallbackFocus}
    />
  );
}
