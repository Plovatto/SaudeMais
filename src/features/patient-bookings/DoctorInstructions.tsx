import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Note } from '@components/bookings/BookingDetails';
import { Reveal } from '@components/ui';
import { instructionsQuery } from './bookings-api';

export function DoctorInstructions({ appointmentId }: { appointmentId: string }) {
  const { t } = useTranslation('visitRecord');
  const { data } = useQuery(instructionsQuery(appointmentId));
  return (
    <Reveal value={data} className="[--reveal-gap:--spacing(4.5)]">
      {(text) => (
        <dl aria-live="polite">
          <Note label={t('instructions.title')}>{text}</Note>
        </dl>
      )}
    </Reveal>
  );
}
