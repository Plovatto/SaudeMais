import { useQueryClient } from '@tanstack/react-query';
import { useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Drawer, useToast } from '@components/ui';
import type { DoctorAppointment } from '@lib/api/models';
import { civilDateInSaoPaulo } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { CertificateForm } from './CertificateForm';
import { DeclarationForm } from './DeclarationForm';
import { documentsApi, type DocumentKind, type IssueDocumentBody } from './documents-api';
import { PrescriptionForm } from './PrescriptionForm';

const TITLES = {
  prescription: 'prescription.title',
  certificate: 'certificate.title',
  attendance_declaration: 'declaration.title',
} as const satisfies Record<DocumentKind, string>;

const ISSUED = {
  prescription: 'prescription.issued',
  certificate: 'certificate.issued',
  attendance_declaration: 'declaration.issued',
} as const satisfies Record<DocumentKind, string>;

const issuedKey = (body: IssueDocumentBody) =>
  body.kind === 'prescription' && body.content.type === 'special_control'
    ? 'prescription.issuedHeld'
    : ISSUED[body.kind];

export interface IssueDocumentDrawerProps {
  appointment: DoctorAppointment;
  kind: DocumentKind | null;
  fallbackFocus: RefObject<HTMLElement | null>;
  onClose: () => void;
  onIssued: () => void;
}

export function IssueDocumentDrawer({
  appointment,
  kind,
  fallbackFocus,
  onClose,
  onIssued,
}: IssueDocumentDrawerProps) {
  const { t } = useTranslation('documents');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [shown, setShown] = useState(kind);
  if (kind && kind !== shown) setShown(kind);
  const appointmentDay = civilDateInSaoPaulo(new Date(appointment.startsAt));

  const issue = async (body: IssueDocumentBody) => {
    setSubmitting(true);
    try {
      await documentsApi.issue(appointment.id, body);
      onIssued();
      onClose();
      show({ tone: 'success', message: t(issuedKey(body)) });
    } finally {
      setSubmitting(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.documents.appointmentAll(appointment.id) });
    }
  };
  const formProps = { submitting, onSubmit: issue, onCancel: onClose };

  return (
    <Drawer
      open={kind !== null}
      onClose={onClose}
      title={shown ? t(TITLES[shown]) : ''}
      dismissible={!submitting}
      fallbackFocus={fallbackFocus}
      wide={shown === 'prescription'}
    >
      {kind === 'prescription' && <PrescriptionForm {...formProps} />}
      {kind === 'certificate' && <CertificateForm appointmentDay={appointmentDay} {...formProps} />}
      {kind === 'attendance_declaration' && (
        <DeclarationForm
          appointmentDay={appointmentDay}
          startsAt={appointment.startsAt}
          endsAt={appointment.endsAt}
          {...formProps}
        />
      )}
    </Drawer>
  );
}
