import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuUserCheck } from 'react-icons/lu';
import { Button, useToast, type ButtonProps } from '@components/ui';
import { confirmOwnAttendance } from '@lib/api/attendance-api';
import type { PatientBooking } from '@lib/api/models';
import { errorMessage } from '@lib/messages/errors';
import { refreshPatientBookings } from '@lib/refresh-patient-bookings';
import { isStale } from './stale-appointment';

export interface ConfirmAttendanceButtonProps extends Pick<ButtonProps, 'className' | 'size' | 'variant'> {
  booking: Pick<PatientBooking, 'id' | 'startsAt'>;
}

type State = 'idle' | 'sending' | 'done';

export function ConfirmAttendanceButton({ booking, ...style }: ConfirmAttendanceButtonProps) {
  const { t } = useTranslation('attendance');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const [state, setState] = useState<State>('idle');

  const confirm = async () => {
    setState('sending');
    try {
      await confirmOwnAttendance(booking.id, booking.startsAt);
      setState('done');
      show({ message: t('confirm.success'), tone: 'success' });
    } catch (error) {
      setState('idle');
      show({ message: isStale(error) ? t('confirm.stale') : errorMessage(error), tone: 'danger' });
    }
    await refreshPatientBookings(queryClient);
  };

  return (
    <Button
      {...style}
      swap
      icon={<LuUserCheck />}
      loading={state === 'sending'}
      done={state === 'done'}
      onClick={() => void confirm()}
    >
      {t('confirm.action')}
    </Button>
  );
}
