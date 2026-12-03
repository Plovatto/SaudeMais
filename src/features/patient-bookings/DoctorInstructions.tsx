import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LuClipboardList } from 'react-icons/lu';
import { DetailSection } from '@components/bookings/DetailSection';
import { Reveal } from '@components/ui';
import { instructionsQuery } from './bookings-api';

export function DoctorInstructions({ appointmentId }: { appointmentId: string }) {
  const { t } = useTranslation('visitRecord');
  const { data } = useQuery(instructionsQuery(appointmentId));
  return (
    <Reveal value={data} className="[--reveal-gap:--spacing(4.5)]">
      {(text) => (
        <DetailSection icon={<LuClipboardList />} title={t('instructions.title')}>
          <p className="text-text text-sm/relaxed break-words whitespace-pre-line">{text}</p>
        </DetailSection>
      )}
    </Reveal>
  );
}
