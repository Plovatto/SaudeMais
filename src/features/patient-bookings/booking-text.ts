import type { PatientBooking } from '@lib/api/models';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

export const blockedNotes: Partial<
  Record<NonNullable<PatientBooking['actions']['cancelBlockedReason']>, string>
> = liveLabels({}, ['started'] as const, (reason) => i18n.t(`bookings:cancelBlocked.${reason}`));
