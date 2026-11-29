import type { PatientBooking } from '@lib/api/models';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

type RescheduleBlock = NonNullable<PatientBooking['actions']['rescheduleBlockedReason']>;

const NOTE_KEYS = { window_closed: 'windowClosed', limit: 'limit' } as const;

export const rescheduleBlockedNotes: Partial<Record<RescheduleBlock, string>> = liveLabels(
  {},
  Object.keys(NOTE_KEYS) as (keyof typeof NOTE_KEYS)[],
  (reason) => i18n.t(`bookings:reschedule.${NOTE_KEYS[reason]}`),
);

export const rescheduleClosedNote = () => i18n.t('bookings:reschedule.closed');

export const reschedulesLeftText = (left: number) => i18n.t('bookings:reschedule.left', { count: left });
