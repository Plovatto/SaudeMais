import { useTranslation } from 'react-i18next';
import { LuStethoscope } from 'react-icons/lu';
import { ReschedulePage } from '@components/booking-form/ReschedulePage';
import { visitTypeLabels } from '@constants/visit-types';
import { queryKeys } from '@lib/query-keys';
import { bookingApi, type Appointment } from './booking-api';

export function RescheduleAppointmentPage() {
  const { t } = useTranslation('booking', { keyPrefix: 'appointment.reschedule' });
  return (
    <ReschedulePage<Appointment>
      kind="appointment"
      load={bookingApi.detail}
      actionsOf={({ patientActions }) => patientActions}
      formLabel={t('formLabel')}
      notice={({ status }) => (status === 'pending' ? t('noticePending') : t('noticeAgain'))}
      confirmNote={t('confirmNote')}
      bookedMessage={t('booked')}
      emptyNote={t('empty')}
      details={({ doctor, specialty, visitType, unit }) => ({
        icon: <LuStethoscope />,
        kindLabel: t('kind'),
        title: doctor.fullName,
        subtitle: `${specialty.name} · ${visitTypeLabels[visitType]}`,
        unitName: unit.name,
        unitAddress: unit.address,
        changeHint: t('changeHint'),
        calendarHint: t('calendarHint', { name: doctor.fullName }),
      })}
      availability={({ id, doctor }) => ({
        queryKey: queryKeys.booking.availability(doctor.id, id),
        load: (signal, page) => bookingApi.availability(doctor.id, page, signal, id),
      })}
      reschedule={bookingApi.reschedule}
    />
  );
}
