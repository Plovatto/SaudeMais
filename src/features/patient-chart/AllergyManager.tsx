import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPencil } from 'react-icons/lu';
import { AllergiesCard } from '@components/clinical-lists/ReportedListCards';
import { Button, Drawer } from '@components/ui';
import { usePresence } from '@hooks/usePresence';
import { MOTION_MS } from '@lib/motion';
import { queryKeys } from '@lib/query-keys';
import type { ClinicalSummary } from '@components/clinical-lists/clinical-lookup-api';
import { clinicalApi } from './clinical-api';

export interface AllergyManagerProps {
  patientId: string;
  allergies: ClinicalSummary['allergies'];
}

export function AllergyManager({ patientId, allergies }: AllergyManagerProps) {
  const { t } = useTranslation('clinicalLists');
  const [open, setOpen] = useState(false);
  const presence = usePresence(open, MOTION_MS.slowExit);
  const api = useMemo(() => clinicalApi(patientId), [patientId]);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        icon={<LuPencil />}
        aria-haspopup="dialog"
        aria-label={t('banner.manageLabel')}
        onClick={() => setOpen(true)}
        className="shrink-0"
      >
        {t('banner.manage')}
      </Button>
      <Drawer open={open} onClose={() => setOpen(false)} title={t('banner.label')}>
        {presence.mounted && (
          <AllergiesCard
            bare
            audience="doctor"
            items={allergies.items}
            state={allergies.state}
            api={api}
            invalidate={[queryKeys.doctor.clinicalSummary(patientId)]}
            confirm={api.confirmAllergy}
          />
        )}
      </Drawer>
    </>
  );
}
