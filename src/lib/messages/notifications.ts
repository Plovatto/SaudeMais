import { ADMIN_USERS_PATH, adminUserUrl } from '@constants/admin-users';
import {
  areas,
  bookingUrl,
  examResultUrl,
  PATIENT_BOOKINGS_PATH,
  PATIENT_PAST_PATH,
  type Role,
} from '@constants/areas';
import { AGENDA_TABS, doctorAgendaUrl } from '@constants/doctor-agenda';
import { isDocumentKind } from '@constants/documents';
import type { PatientBooking, UserNotification } from '@lib/api/models';
import { formatCivilDate, formatDate, formatTime, isCivilDate } from '@lib/date';
import { i18n } from '@lib/i18n';

type Params = UserNotification['params'];
type Canceller = NonNullable<PatientBooking['cancellation']>['byRole'];

interface NotificationText {
  title: string;
  body: string;
}

const textParam = (params: Params, key: string) => {
  const value = params[key];
  return typeof value === 'string' && value.trim() ? value : null;
};

const at = (params: Params, { time = true } = {}) => {
  const startsAt = textParam(params, 'startsAt');
  if (!startsAt || Number.isNaN(Date.parse(startsAt))) return '';
  const day = formatCivilDate(startsAt, { year: false });
  return time
    ? i18n.t('notifications:at.dateTime', { day, time: formatTime(startsAt) })
    : i18n.t('notifications:at.date', { day });
};

const dueDate = (params: Params) => {
  const due = textParam(params, 'dueOn');
  return due && isCivilDate(due) ? formatDate(due) : '';
};

const documentKind = (params: Params) => {
  const kind = textParam(params, 'kind');
  return i18n.t(`notifications:documentKinds.${isDocumentKind(kind) ? kind : 'default'}`);
};

const isCanceller = (role: string): role is Canceller => i18n.exists(`notifications:cancellers.${role}`);

export const cancellerText = (role: Canceller) => i18n.t(`notifications:cancellers.${role}`);

const cancelledBy = (params: Params) => {
  const role = textParam(params, 'cancelledByRole');
  return role && isCanceller(role) ? ` ${cancellerText(role)}` : '';
};

export function notificationText({
  type,
  params,
}: Pick<UserNotification, 'type' | 'params'>): NotificationText {
  const key = `notifications:types.${type}.title`;
  if (!i18n.exists(key)) {
    return { title: i18n.t('notifications:default.title'), body: i18n.t('notifications:default.body') };
  }
  const values = {
    at: at(params, { time: type !== 'exam_result_available' }),
    by: cancelledBy(params),
    name: textParam(params, 'fullName') ?? i18n.t('notifications:someone'),
    document: documentKind(params),
    count: typeof params.count === 'number' ? params.count : 1,
    due: dueDate(params),
  };
  return {
    title: i18n.t(`notifications:types.${type}.title`, values),
    body: i18n.t(`notifications:types.${type}.body`, {
      ...values,
      ...(params.cpfHeld === true && { context: 'cpfHeld' }),
    }),
  };
}

const doctorHistory = doctorAgendaUrl(AGENDA_TABS.history);

export function notificationTarget({ type, bookingId, params }: UserNotification, role: Role): string {
  switch (type) {
    case 'appointment_requested':
    case 'appointment_rescheduled':
      return doctorAgendaUrl(AGENDA_TABS.pending);
    case 'appointment_cancelled_by_patient':
      return doctorHistory;
    case 'appointment_confirmed':
      return PATIENT_BOOKINGS_PATH;
    case 'appointment_cancelled':
      return role === 'doctor' ? doctorHistory : PATIENT_PAST_PATH;
    case 'appointment_expired':
      return PATIENT_PAST_PATH;
    case 'exam_result_available':
      return bookingId ? examResultUrl(bookingId) : PATIENT_PAST_PATH;
    case 'document_issued':
      return bookingId ? bookingUrl(bookingId, true) : PATIENT_PAST_PATH;
    case 'exam_requested':
    case 'follow_up_suggested':
      return areas.patient.base;
    case 'user_registered':
      return typeof params.userId === 'string' ? adminUserUrl(params.userId) : ADMIN_USERS_PATH;
    default:
      return areas[role].base;
  }
}
