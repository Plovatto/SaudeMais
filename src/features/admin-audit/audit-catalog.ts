import type { IconType } from 'react-icons';
import {
  LuBuilding2,
  LuCalendarOff,
  LuClipboardList,
  LuDoorOpen,
  LuFileHeart,
  LuFlaskConical,
  LuHeartPulse,
  LuKeyRound,
  LuLanguages,
  LuMegaphone,
  LuNotebookPen,
  LuSlidersHorizontal,
  LuStethoscope,
  LuUserRound,
} from 'react-icons/lu';
import {
  ANNOUNCEMENT_SEVERITIES,
  type AnnouncementSeverity,
} from '@components/announcements/announcement-display';
import type { SoftTone } from '@components/ui/styles';
import { areas, type Role } from '@constants/areas';
import { WEEKDAYS } from '@constants/weekdays';
import { formatDate, formatDateTime, isCivilDate } from '@lib/date';
import { i18n } from '@lib/i18n';
import { formatList } from '@lib/intl';
import { liveLabels } from '@lib/live-labels';
import type { AuditAction, AuditLog } from './audit-api';

type Subject = AuditAction extends `${infer S}.${string}` ? S : never;

type AreaKey =
  | 'accounts'
  | 'doctors'
  | 'catalog'
  | 'policy'
  | 'integrations'
  | 'examResults'
  | 'announcements'
  | 'glossary'
  | 'patientCharts'
  | 'closures'
  | 'clinicalDocuments'
  | 'clinicalNotes'
  | 'clinicalLists'
  | 'visits';

const auditArea = <const Subjects extends readonly Subject[]>(
  key: AreaKey,
  icon: IconType,
  tone: SoftTone,
  subjects: Subjects,
) => liveLabels({ icon, tone, subjects }, ['label'], () => i18n.t(`audit:areas.${key}`));

export const AUDIT_AREAS = [
  auditArea('accounts', LuUserRound, 'info', ['user']),
  auditArea('doctors', LuStethoscope, 'accent', ['doctor_profile', 'doctor_schedule', 'doctor_time_off']),
  auditArea('catalog', LuBuilding2, 'neutral', ['specialty', 'unit', 'exam_type', 'unit_exam_offer']),
  auditArea('policy', LuSlidersHorizontal, 'warning', ['policy']),
  auditArea('integrations', LuKeyRound, 'danger', ['integration_client']),
  auditArea('examResults', LuFlaskConical, 'success', ['exam_result']),
  auditArea('announcements', LuMegaphone, 'accent', ['announcement']),
  auditArea('glossary', LuLanguages, 'info', ['translation_glossary']),
  auditArea('patientCharts', LuHeartPulse, 'success', ['patient_chart']),
  auditArea('closures', LuCalendarOff, 'warning', ['unit_closure']),
  auditArea('clinicalDocuments', LuFileHeart, 'success', ['clinical_document']),
  auditArea('clinicalNotes', LuNotebookPen, 'accent', ['clinical_note']),
  auditArea('clinicalLists', LuClipboardList, 'danger', [
    'allergy',
    'allergy_statement',
    'problem',
    'medication',
  ]),
  auditArea('visits', LuDoorOpen, 'info', ['appointment']),
] as const;

const ACTIONS = Object.keys({
  'user.created': true,
  'user.updated': true,
  'user.deactivated': true,
  'user.reactivated': true,
  'user.password_reset_sent': true,
  'user.role_granted': true,
  'user.role_revoked': true,
  'user.data_exported': true,
  'user.anonymized': true,
  'user.cpf_held': true,
  'doctor_profile.created': true,
  'doctor_profile.updated': true,
  'doctor_profile.deleted': true,
  'doctor_schedule.saved': true,
  'doctor_time_off.created': true,
  'doctor_time_off.deleted': true,
  'specialty.created': true,
  'specialty.updated': true,
  'specialty.activated': true,
  'specialty.deactivated': true,
  'unit.created': true,
  'unit.updated': true,
  'unit.activated': true,
  'unit.deactivated': true,
  'exam_type.created': true,
  'exam_type.updated': true,
  'exam_type.activated': true,
  'exam_type.deactivated': true,
  'unit_exam_offer.saved': true,
  'policy.updated': true,
  'integration_client.created': true,
  'integration_client.revoked': true,
  'exam_result.created': true,
  'exam_result.amended': true,
  'exam_result.read': true,
  'announcement.created': true,
  'announcement.updated': true,
  'announcement.deleted': true,
  'translation_glossary.created': true,
  'translation_glossary.updated': true,
  'translation_glossary.deleted': true,
  'patient_chart.read': true,
  'unit_closure.created': true,
  'unit_closure.deleted': true,
  'unit_closure.bookings_cancelled': true,
  'clinical_document.issued': true,
  'clinical_document.revoked': true,
  'clinical_document.read': true,
  'clinical_note.created': true,
  'clinical_note.updated': true,
  'clinical_note.read': true,
  'clinical_note.history_read': true,
  'clinical_note.addendum_created': true,
  'clinical_document.signed': true,
  'allergy.created': true,
  'allergy.updated': true,
  'allergy.confirmed': true,
  'allergy.removed': true,
  'allergy_statement.updated': true,
  'problem.created': true,
  'problem.updated': true,
  'problem.removed': true,
  'medication.created': true,
  'medication.updated': true,
  'medication.confirmed': true,
  'medication.removed': true,
  'appointment.arrived': true,
  'appointment.arrival_undone': true,
  'appointment.started': true,
} satisfies Record<AuditAction, true>) as AuditAction[];

export const ACTION_LABELS: Readonly<Record<AuditAction, string>> = liveLabels({}, ACTIONS, (action) =>
  i18n.t(`audit:actions.${action}`),
);

const ENTITIES = [
  'user',
  'doctor_profile',
  'specialty',
  'unit',
  'exam_type',
  'settings',
  'integration_client',
  'exam_result',
  'announcement',
  'translation_glossary',
  'unit_closure',
  'clinical_document',
  'clinical_note',
  'allergy',
  'problem',
  'medication',
  'appointment',
] as const;

export const ENTITY_LABELS: Readonly<Record<string, string>> = liveLabels({}, ENTITIES, (entity) =>
  i18n.t(`audit:entities.${entity}`),
);

export const isAuditAction = (value: string): value is AuditAction => Object.hasOwn(ACTION_LABELS, value);

const subjectOf = (action: string) => action.slice(0, action.indexOf('.'));

export const actionsOf = (area: (typeof AUDIT_AREAS)[number]) =>
  ACTIONS.filter((action) => (area.subjects as readonly string[]).includes(subjectOf(action)));

const FALLBACK_AREA = AUDIT_AREAS[2];

export const areaOf = (action: string) =>
  AUDIT_AREAS.find((area) => (area.subjects as readonly string[]).includes(subjectOf(action))) ??
  FALLBACK_AREA;

export const actionLabel = (action: string) => (isAuditAction(action) ? ACTION_LABELS[action] : action);

export function actorName({ actorType, actor }: Pick<AuditLog, 'actorType' | 'actor'>): string {
  if (actor) return actor.fullName;
  if (actorType === 'system') return i18n.t('audit:actors.system');
  if (actorType === 'integration') return i18n.t('audit:actors.integration');
  return i18n.t('audit:actors.removed');
}

const FIELDS = [
  'fields',
  'fullName',
  'name',
  'email',
  'phone',
  'role',
  'roles',
  'council',
  'address',
  'hours',
  'code',
  'kind',
  'durationMin',
  'appointmentDurationMin',
  'preparationNotes',
  'isActive',
  'registryNumber',
  'registryUf',
  'specialtyId',
  'unitId',
  'examTypeId',
  'capacityPerSlot',
  'activeDays',
  'ranges',
  'date',
  'bookingId',
  'version',
  'status',
  'keyPrefix',
  'title',
  'body',
  'severity',
  'audienceRoles',
  'audienceUnitIds',
  'audienceSpecialtyIds',
  'startsAt',
  'endsAt',
  'minLeadMinutes',
  'bookingHorizonDays',
  'appointmentLateWindowHours',
  'examLateWindowHours',
  'maxReschedules',
  'maxActiveBookings',
  'maxActiveAppointments',
  'maxActiveExams',
  'reminderLeadHours',
  'autoCompleteAfterHours',
  'notificationRetentionDays',
  'auditRetentionDays',
  'term',
  'builtInKey',
  'active',
  'startsOn',
  'endsOn',
  'cancelledBookings',
  'units',
  'cpf',
] as const;

const LABELS: Readonly<Record<string, string>> = liveLabels({}, FIELDS, (field) =>
  i18n.t(`audit:fields.${field}`),
);

const STATUSES: Readonly<Record<string, string>> = liveLabels({}, ['final', 'amended'] as const, (status) =>
  i18n.t(`audit:values.status.${status}`),
);

const KINDS: Readonly<Record<string, string>> = liveLabels(
  {},
  ['lab', 'imaging', 'prescription', 'certificate', 'attendance_declaration'] as const,
  (kind) => i18n.t(`audit:values.kind.${kind}`),
);

const roleLabel = (role: string) => (Object.hasOwn(areas, role) ? areas[role as Role].label : role);

const fieldLabel = (key: string) => LABELS[key] ?? key;

const UNITS: readonly (readonly [suffix: string, unit: 'hours' | 'days' | 'minutes'])[] = [
  ['Hours', 'hours'],
  ['Days', 'days'],
  ['Minutes', 'minutes'],
  ['Min', 'minutes'],
];

function numberText(key: string, value: number): string {
  if (key === 'activeDays') return WEEKDAYS[value % 7] ?? String(value);
  const unit = UNITS.find(([suffix]) => key.endsWith(suffix));
  return unit ? i18n.t(`audit:units.${unit[1]}`, { count: value }) : String(value);
}

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T/;

function scalarText(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return i18n.t(value ? 'audit:values.yes' : 'audit:values.no');
  if (typeof value === 'number') return numberText(key, value);
  if (typeof value !== 'string') return JSON.stringify(value);
  if (key === 'role' || key === 'roles' || key === 'audienceRoles')
    return formatList(value.split(',').map(roleLabel));
  if (key === 'severity')
    return Object.hasOwn(ANNOUNCEMENT_SEVERITIES, value)
      ? ANNOUNCEMENT_SEVERITIES[value as AnnouncementSeverity].label
      : value;
  if (key === 'status') return STATUSES[value] ?? value;
  if (key === 'kind') return KINDS[value] ?? value;
  if (ISO_INSTANT.test(value)) return formatDateTime(value);
  if (isCivilDate(value)) return formatDate(value);
  return value;
}

const isChange = (value: unknown): value is { from: unknown; to: unknown } =>
  typeof value === 'object' && value !== null && 'from' in value && 'to' in value;

function valueText(key: string, value: unknown): string {
  if (isChange(value)) return `${scalarText(key, value.from)} → ${scalarText(key, value.to)}`;
  if (!Array.isArray(value)) return scalarText(key, value);
  if (value.length === 0) return '—';
  if (key === 'fields') return formatList(value.map((item) => fieldLabel(String(item))));
  return formatList(value.map((item) => scalarText(key, item)));
}

export interface MetadataRow {
  key: string;
  label: string;
  value: string;
}

export const metadataRows = (metadata: Record<string, unknown>): MetadataRow[] =>
  Object.entries(metadata).map(([key, value]) => ({
    key,
    label: fieldLabel(key),
    value: valueText(key, value),
  }));

export function subjectOfEntry({ metadata }: Pick<AuditLog, 'metadata'>): string | undefined {
  const named = metadata['title'] ?? metadata['name'] ?? metadata['term'];
  return typeof named === 'string' && named !== '' ? named : undefined;
}
