import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DetailTabs } from '@components/bookings/DetailTabs';
import { shownTabs, type DetailTab } from '@components/bookings/detail-tabs';
import { canIssueDocuments, hasDocumentsSection } from '@components/clinical-documents/document-display';
import { appointmentDocumentsQuery } from '@components/clinical-documents/documents-api';
import { DocumentsSection } from '@components/clinical-documents/DocumentsSection';
import { CloseButton } from '@components/ui';
import { headerBar } from '@components/ui/styles';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';
import {
  AppointmentActions,
  AppointmentHeading,
  AppointmentInfo,
  AppointmentStatus,
} from './AppointmentCard';
import type { DecisionState } from './DecisionButton';
import { VisitRecordPanel } from './VisitRecordPanel';

export interface AppointmentDetailProps extends DecisionState {
  appointment: DoctorAppointment;
  titleId: string;
  onCancel: (appointment: DoctorAppointment) => void;
  onClose?: () => void;
}

type Section = 'summary' | 'record' | 'documents';

function useDetailTabs(appointment: DoctorAppointment): DetailTab<Section>[] {
  const { t } = useTranslation('doctorAgenda');
  const documents = useQuery({
    ...appointmentDocumentsQuery(appointment.id, 1),
    enabled: hasDocumentsSection(appointment),
  });
  const tab = (value: Section, available: boolean, content: ReactNode) => ({
    value,
    label: t(`detail.tabs.${value}`),
    available,
    content,
  });
  return [
    tab('summary', true, <AppointmentInfo appointment={appointment} />),
    tab('record', appointment.status === 'completed', <VisitRecordPanel appointment={appointment} />),
    tab(
      'documents',
      canIssueDocuments(appointment) || (documents.data?.total ?? 0) > 0,
      <DocumentsSection key={appointment.id} appointment={appointment} />,
    ),
  ];
}

export function AppointmentDetail({ appointment, titleId, onClose, ...state }: AppointmentDetailProps) {
  const { t } = useTranslation('doctorAgenda');
  const tabs = useDetailTabs(appointment);
  return (
    <article aria-labelledby={titleId} className="flex flex-col">
      <header className={cx(headerBar, 'py-3.5')}>
        <AppointmentStatus appointment={appointment} />
        <span className="flex-1" />
        {onClose && <CloseButton onClick={onClose} />}
      </header>
      <div data-cascade className="flex flex-col gap-[18px] px-4 pb-5 lg:px-5">
        <AppointmentHeading
          appointment={appointment}
          titleId={titleId}
          divided={shownTabs(tabs).length < 2}
        />
        <DetailTabs label={t('detail.sections')} tabs={tabs} resetKey={appointment.id} />
      </div>
      <AppointmentActions appointment={appointment} {...state} />
    </article>
  );
}
