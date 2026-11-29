import type { ReactNode } from 'react';
import { LuClipboardCheck, LuFileHeart, LuPill } from 'react-icons/lu';
import { hasStarted } from '@components/bookings/booking-display';
import type { DoctorAppointment } from '@lib/api/models';
import type { DocumentKind } from './documents-api';

export const DOCUMENT_ICONS: Record<DocumentKind, ReactNode> = {
  prescription: <LuPill />,
  certificate: <LuFileHeart />,
  attendance_declaration: <LuClipboardCheck />,
};

type AppointmentState = Pick<DoctorAppointment, 'status' | 'startsAt'>;

export const canIssueDocuments = ({ status, startsAt }: AppointmentState) =>
  status === 'completed' || (status === 'confirmed' && hasStarted(startsAt));

export const hasDocumentsSection = (appointment: AppointmentState) =>
  canIssueDocuments(appointment) || appointment.status === 'no_show';
