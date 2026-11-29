import { z } from 'zod';
import { WEEKDAYS } from '@constants/weekdays';
import { i18n } from '@lib/i18n';
import { formatTimeRange } from '@lib/time-of-day';
import type { DoctorSchedule, DurationMin, ScheduleBody, UnitHours } from './schedule-api';

export const MAX_RANGES = 12;
export const DAY_END = 24 * 60;
export const STEP = 5;
export const DAY_ORDER: readonly number[] = [1, 2, 3, 4, 5, 6, 0];

const range = z.object({ startMin: z.number().int(), endMin: z.number().int() });
const day = z.object({ isActive: z.boolean(), ranges: z.array(range).max(MAX_RANGES) });

export type ScheduleValues = { days: Day[]; appointmentDurationMin: number };
type Day = z.infer<typeof day>;
type Range = z.infer<typeof range>;

export const DURATIONS: readonly DurationMin[] = [15, 20, 30, 45, 60];

type UnitHour = UnitHours[number];

export const unitFor = (unitHours: UnitHours, weekday: number): UnitHour | undefined =>
  unitHours.find((hours) => hours.weekday === weekday);

export const rangePath = (weekday: number, index: number) => `days.${weekday}.ranges.${index}` as const;

function overlapping(ranges: Range[]): Set<number> {
  const flagged = new Set<number>();
  let latestEnd = -1;
  ranges
    .map((item, index) => ({ ...item, index }))
    .sort((a, b) => a.startMin - b.startMin)
    .forEach((item) => {
      if (item.startMin < latestEnd) flagged.add(item.index);
      latestEnd = Math.max(latestEnd, item.endMin);
    });
  return flagged;
}

function unitMessage(item: Range, unit: UnitHour | undefined): string | null {
  if (!unit) return i18n.t('doctorSchedule:day.unitClosed');
  if (item.startMin < unit.openMin || item.endMin > unit.closeMin) {
    return i18n.t('doctorSchedule:errors.outsideUnit', {
      hours: formatTimeRange(unit.openMin, unit.closeMin),
    });
  }
  return null;
}

export function scheduleSchema(unitHours: UnitHours) {
  const shape = { days: z.array(day).length(WEEKDAYS.length), appointmentDurationMin: z.number().int() };
  return z.object(shape).superRefine(({ days }, context) => {
    days.forEach(({ ranges }, weekday) => {
      const overlaps = overlapping(ranges);
      const unit = unitFor(unitHours, weekday);
      ranges.forEach((item, index) => {
        const message =
          item.startMin >= item.endMin
            ? i18n.t('doctorSchedule:errors.endBeforeStart')
            : overlaps.has(index)
              ? i18n.t('doctorSchedule:errors.overlap')
              : unitMessage(item, unit);
        if (message) context.addIssue({ code: 'custom', path: ['days', weekday, 'ranges', index], message });
      });
    });
  });
}

export function toValues({ days, appointmentDurationMin }: DoctorSchedule): ScheduleValues {
  return {
    appointmentDurationMin,
    days: WEEKDAYS.map((_name, weekday) => {
      const found = days.find((entry) => entry.weekday === weekday);
      return {
        isActive: found?.isActive ?? false,
        ranges: (found?.ranges ?? []).map(({ startMin, endMin }) => ({ startMin, endMin })),
      };
    }),
  };
}

export const isDuration = (value: number): value is DurationMin =>
  DURATIONS.some((option) => option === value);

export function toBody(
  { days, appointmentDurationMin }: ScheduleValues,
  loaded: DoctorSchedule,
): ScheduleBody {
  const body = { days: days.map((entry, weekday) => ({ weekday, ...entry })) };
  if (appointmentDurationMin === loaded.appointmentDurationMin) return body;
  if (appointmentDurationMin === loaded.specialtyDurationMin)
    return { ...body, appointmentDurationMin: null };
  return isDuration(appointmentDurationMin) ? { ...body, appointmentDurationMin } : body;
}

function coveredRanges({ isActive, ranges }: Day): Range[] {
  if (!isActive) return [];
  const covered: Range[] = [];
  let coveredUntil = -1;
  [...ranges]
    .sort((a, b) => a.startMin - b.startMin)
    .forEach(({ startMin, endMin }) => {
      const from = Math.max(startMin, coveredUntil);
      if (endMin <= from) return;
      covered.push({ startMin: from, endMin });
      coveredUntil = endMin;
    });
  return covered;
}

export const dayMinutes = (day: Day): number =>
  coveredRanges(day).reduce((total, { startMin, endMin }) => total + endMin - startMin, 0);

const daySlots = (day: Day, durationMin: number): number =>
  coveredRanges(day).reduce(
    (total, { startMin, endMin }) => total + Math.floor((endMin - startMin) / durationMin),
    0,
  );

export const weeklySlots = ({ days, appointmentDurationMin }: ScheduleValues) =>
  days.reduce((total, entry) => total + daySlots(entry, appointmentDurationMin), 0);

export function nextRange(ranges: Range[], unit: UnitHour | undefined): Range | null {
  if (!unit) return null;
  const startMin = Math.max(unit.openMin, ...ranges.map((item) => item.endMin));
  if (startMin + STEP > unit.closeMin) return null;
  return { startMin, endMin: Math.min(startMin + 4 * 60, unit.closeMin) };
}
