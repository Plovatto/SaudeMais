import type { IconType } from 'react-icons';
import {
  LuBuilding2,
  LuFlaskConical,
  LuKeyRound,
  LuMegaphone,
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
import { plural } from '@lib/plural';
import type { AuditAction, AuditLog } from './audit-api';

type Subject = AuditAction extends `${infer S}.${string}` ? S : never;

interface AuditArea {
  label: string;
  icon: IconType;
  tone: SoftTone;
  subjects: readonly Subject[];
}

export const AUDIT_AREAS = [
  { label: 'Contas', icon: LuUserRound, tone: 'info', subjects: ['user'] },
  {
    label: 'Médicos',
    icon: LuStethoscope,
    tone: 'accent',
    subjects: ['doctor_profile', 'doctor_schedule', 'doctor_time_off'],
  },
  {
    label: 'Catálogo e unidades',
    icon: LuBuilding2,
    tone: 'neutral',
    subjects: ['specialty', 'unit', 'exam_type', 'unit_exam_offer'],
  },
  { label: 'Regras da clínica', icon: LuSlidersHorizontal, tone: 'warning', subjects: ['policy'] },
  { label: 'Integrações', icon: LuKeyRound, tone: 'danger', subjects: ['integration_client'] },
  { label: 'Resultados de exames', icon: LuFlaskConical, tone: 'success', subjects: ['exam_result'] },
  { label: 'Comunicados', icon: LuMegaphone, tone: 'accent', subjects: ['announcement'] },
] as const satisfies readonly AuditArea[];

export const ACTION_LABELS: Record<AuditAction, string> = {
  'user.created': 'Conta criada',
  'user.updated': 'Conta alterada',
  'user.deactivated': 'Conta desativada',
  'user.reactivated': 'Conta reativada',
  'user.password_reset_sent': 'Link para nova senha enviado',
  'user.role_granted': 'Perfil concedido',
  'user.role_revoked': 'Perfil retirado',
  'doctor_profile.created': 'Perfil de médico criado',
  'doctor_profile.updated': 'Perfil de médico alterado',
  'doctor_profile.deleted': 'Perfil de médico removido',
  'doctor_schedule.saved': 'Horários de atendimento salvos',
  'doctor_time_off.created': 'Dia bloqueado na agenda',
  'doctor_time_off.deleted': 'Dia desbloqueado na agenda',
  'specialty.created': 'Especialidade criada',
  'specialty.updated': 'Especialidade alterada',
  'specialty.activated': 'Especialidade ativada',
  'specialty.deactivated': 'Especialidade desativada',
  'unit.created': 'Unidade criada',
  'unit.updated': 'Unidade alterada',
  'unit.activated': 'Unidade ativada',
  'unit.deactivated': 'Unidade desativada',
  'exam_type.created': 'Tipo de exame criado',
  'exam_type.updated': 'Tipo de exame alterado',
  'exam_type.activated': 'Tipo de exame ativado',
  'exam_type.deactivated': 'Tipo de exame desativado',
  'unit_exam_offer.saved': 'Exame da unidade salvo',
  'policy.updated': 'Regras da clínica alteradas',
  'integration_client.created': 'Chave de integração criada',
  'integration_client.revoked': 'Chave de integração revogada',
  'exam_result.created': 'Resultado de exame publicado',
  'exam_result.amended': 'Resultado de exame corrigido',
  'exam_result.read': 'Resultado de exame visto',
  'announcement.created': 'Comunicado criado',
  'announcement.updated': 'Comunicado alterado',
  'announcement.deleted': 'Comunicado apagado',
};

export const ENTITY_LABELS: Record<string, string> = {
  user: 'Conta',
  doctor_profile: 'Perfil de médico',
  specialty: 'Especialidade',
  unit: 'Unidade',
  exam_type: 'Tipo de exame',
  settings: 'Regras da clínica',
  integration_client: 'Chave de integração',
  exam_result: 'Resultado de exame',
  announcement: 'Comunicado',
};

const ACTIONS = Object.keys(ACTION_LABELS) as AuditAction[];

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
  if (actorType === 'system') return 'Rotina automática';
  if (actorType === 'integration') return 'Integração do laboratório';
  return 'Conta removida';
}

const LABELS: Record<string, string> = {
  fields: 'Campos alterados',
  fullName: 'Nome',
  name: 'Nome',
  email: 'E-mail',
  phone: 'Telefone',
  role: 'Perfil',
  roles: 'Perfis',
  council: 'Conselho',
  address: 'Endereço',
  hours: 'Dias com horário',
  code: 'Código',
  kind: 'Tipo',
  durationMin: 'Duração',
  appointmentDurationMin: 'Duração da consulta',
  preparationNotes: 'Preparo',
  isActive: 'Ativo',
  registryNumber: 'Registro profissional',
  registryUf: 'UF do registro',
  specialtyId: 'Especialidade',
  unitId: 'Unidade',
  examTypeId: 'Tipo de exame',
  capacityPerSlot: 'Exames ao mesmo tempo',
  activeDays: 'Dias de atendimento',
  ranges: 'Faixas de horário',
  date: 'Dia',
  bookingId: 'Agendamento',
  version: 'Versão',
  status: 'Situação',
  keyPrefix: 'Início da chave',
  title: 'Título',
  body: 'Texto',
  severity: 'Importância',
  audienceRoles: 'Para quem',
  startsAt: 'Início',
  endsAt: 'Fim',
  minLeadMinutes: 'Antecedência mínima',
  bookingHorizonDays: 'Agenda aberta',
  appointmentLateWindowHours: 'Prazo para cancelar consultas',
  examLateWindowHours: 'Prazo para cancelar exames',
  maxReschedules: 'Reagendamentos',
  maxActiveBookings: 'Agendamentos ativos por paciente',
  maxActiveAppointments: 'Consultas ativas por paciente',
  maxActiveExams: 'Exames ativos por paciente',
  reminderLeadHours: 'Lembrete por e-mail',
  autoCompleteAfterHours: 'Conclusão automática',
  notificationRetentionDays: 'Notificações guardadas',
  auditRetentionDays: 'Auditoria guardada',
};

const STATUSES: Record<string, string> = { final: 'Final', amended: 'Corrigido' };

const KINDS: Record<string, string> = { lab: 'Laboratório', imaging: 'Imagem' };

const roleLabel = (role: string) => (Object.hasOwn(areas, role) ? areas[role as Role].label : role);

const fieldLabel = (key: string) => LABELS[key] ?? key;

const UNITS: readonly (readonly [suffix: string, one: string, many: string])[] = [
  ['Hours', 'hora', 'horas'],
  ['Days', 'dia', 'dias'],
  ['Minutes', 'minuto', 'minutos'],
  ['Min', 'minuto', 'minutos'],
];

function numberText(key: string, value: number): string {
  if (key === 'activeDays') return WEEKDAYS[value % 7] ?? String(value);
  const unit = UNITS.find(([suffix]) => key.endsWith(suffix));
  return unit ? plural(value, unit[1], unit[2]) : String(value);
}

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T/;

function scalarText(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  if (typeof value === 'number') return numberText(key, value);
  if (typeof value !== 'string') return JSON.stringify(value);
  if (key === 'role' || key === 'roles' || key === 'audienceRoles')
    return value.split(',').map(roleLabel).join(', ');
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

function valueText(key: string, value: unknown): string {
  if (!Array.isArray(value)) return scalarText(key, value);
  if (value.length === 0) return '—';
  if (key === 'fields') return value.map((item) => fieldLabel(String(item))).join(', ');
  return value.map((item) => scalarText(key, item)).join(', ');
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
  const named = metadata['title'] ?? metadata['name'];
  return typeof named === 'string' && named !== '' ? named : undefined;
}
