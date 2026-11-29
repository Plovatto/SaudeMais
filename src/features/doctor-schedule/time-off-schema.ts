import { z } from 'zod';
import { addDays, isDateWithin, todayInSaoPaulo, type DateLimits } from '@lib/date';
import { i18n } from '@lib/i18n';
import type { TimeOffBody } from './schedule-api';

export const REASON_MAX = 80;

const DAYS_AHEAD = 365;

export function timeOffLimits(today = todayInSaoPaulo()): DateLimits {
  return { min: today, max: addDays(today, DAYS_AHEAD) };
}

export const timeOffSchema = z.object({
  date: z
    .string()
    .min(1, { error: () => i18n.t('doctorSchedule:timeOff.errors.dateRequired') })
    .refine((value) => isDateWithin(value, timeOffLimits()), {
      error: () => i18n.t('doctorSchedule:timeOff.errors.dateRange', { days: DAYS_AHEAD }),
    }),
  reason: z.string().refine((value) => value.trim().length <= REASON_MAX, {
    error: () => i18n.t('doctorSchedule:timeOff.errors.reasonMax', { max: REASON_MAX }),
  }),
});

export type TimeOffValues = z.infer<typeof timeOffSchema>;

export function toTimeOffBody({ date, reason }: TimeOffValues): TimeOffBody {
  const trimmed = reason.trim();
  return trimmed ? { date, reason: trimmed } : { date };
}
