import { dateTimeFormat, intlText, relativeTimeFormat } from './intl';
import { pluralWord } from './plural';

const TIME_ZONE = 'America/Sao_Paulo';

const invalidDate = () => intlText('date.unavailable');

const dateTime = dateTimeFormat({
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const timeOfDay = dateTimeFormat({ timeZone: TIME_ZONE, timeStyle: 'short' });

const civilDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const dayLabel = dateTimeFormat({
  timeZone: 'UTC',
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
});

const shortDate = dateTimeFormat({ timeZone: 'UTC', day: '2-digit', month: '2-digit' });

const fullDate = dateTimeFormat({
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const longDate = dateTimeFormat({ dateStyle: 'long', timeZone: 'UTC' });

export const formatLongDate = (date: string) => longDate().format(new Date(date));

const utcDay = (date: string) => new Date(`${date}T00:00:00.000Z`);

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? invalidDate() : dateTime().format(date);
}

export function formatTime(iso: string): string {
  return timeOfDay().format(new Date(iso));
}

function partsOf(format: Intl.DateTimeFormat, instant: Date) {
  const parts = format.formatToParts(instant);
  return (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
}

export function civilDateInSaoPaulo(instant: Date): string {
  const part = partsOf(civilDate, instant);
  return `${part('year')}-${part('month')}-${part('day')}`;
}

const wallClock = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function toSaoPauloLocal(iso: string): string {
  const part = partsOf(wallClock, new Date(iso));
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

function offsetAt(instant: number): number {
  const part = partsOf(wallClock, new Date(instant));
  const wall = Date.UTC(
    Number(part('year')),
    Number(part('month')) - 1,
    Number(part('day')),
    Number(part('hour')),
    Number(part('minute')),
    Number(part('second')),
  );
  return wall - instant;
}

export function fromSaoPauloLocal(local: string): string {
  const [year = 0, month = 1, day = 1, hour = 0, minute = 0] = local.split(/[-T:]/).map(Number);
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  const guess = wall - offsetAt(wall);
  return new Date(wall - offsetAt(guess)).toISOString();
}

export function todayInSaoPaulo(now = new Date()): string {
  return civilDateInSaoPaulo(now);
}

export function hourInSaoPaulo(iso: string): number {
  return Number(partsOf(wallClock, new Date(iso))('hour'));
}

export function isCivilDate(value: string): boolean {
  const time = Date.parse(`${value}T00:00:00.000Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
  );
}

export const weekdayOf = (date: string) => utcDay(date).getUTCDay();

export function addDays(date: string, days: number): string {
  const value = utcDay(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function addYears(date: string, years: number): string {
  const shifted = `${String(Number(date.slice(0, 4)) + years).padStart(4, '0')}${date.slice(4)}`;
  return isCivilDate(shifted) ? shifted : `${shifted.slice(0, 8)}28`;
}

export interface DateLimits {
  min: string;
  max: string;
}

export const isDateWithin = (value: string, { min, max }: DateLimits) =>
  isCivilDate(value) && value >= min && value <= max;

export const clampDate = (value: string, { min, max }: DateLimits) =>
  value < min ? min : value > max ? max : value;

export const daysBetween = (from: string, to: string) =>
  Math.round((utcDay(to).getTime() - utcDay(from).getTime()) / DAY_MS);

export function formatDate(date: string, { year = true } = {}): string {
  return (year ? fullDate : shortDate)().format(utcDay(date));
}

export const formatCivilDate = (iso: string, options?: { year?: boolean }) =>
  formatDate(civilDateInSaoPaulo(new Date(iso)), options);

const relativeTime = relativeTimeFormat({ numeric: 'auto', style: 'short' });
const relativeSpan = relativeTimeFormat({ numeric: 'always' });
const relativeLong = relativeTimeFormat({ numeric: 'auto' });

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;
const RELATIVE_DAYS = 7;

function relativeOr(
  iso: string,
  now: Date,
  older: (date: Date, days: number) => string,
  { format = relativeTime(), relativeDays = RELATIVE_DAYS } = {},
): string {
  const date = new Date(iso);
  const elapsed = now.getTime() - date.getTime();
  if (Number.isNaN(elapsed)) return invalidDate();
  if (elapsed < MINUTE_MS) return format.format(0, 'second');
  if (elapsed < HOUR_MS) return format.format(-Math.floor(elapsed / MINUTE_MS), 'minute');
  if (elapsed < DAY_MS) return format.format(-Math.floor(elapsed / HOUR_MS), 'hour');
  const days =
    (utcDay(todayInSaoPaulo(now)).getTime() - utcDay(civilDateInSaoPaulo(date)).getTime()) / DAY_MS;
  return days > relativeDays ? older(date, days) : format.format(-days, 'day');
}

export const formatRelative = (iso: string, now = new Date()) =>
  relativeOr(iso, now, (date) => dateTime().format(date));

const DAYS_PER_WEEK = 7;

export function weekOf(date: string): string[] {
  const monday = addDays(date, -((weekdayOf(date) + 6) % DAYS_PER_WEEK));
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(monday, index));
}

const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;

function spanSince(days: number): string {
  if (days < DAYS_PER_MONTH) return relativeSpan().format(-Math.floor(days / DAYS_PER_WEEK), 'week');
  if (days < DAYS_PER_YEAR) return relativeSpan().format(-Math.floor(days / DAYS_PER_MONTH), 'month');
  return relativeSpan().format(-Math.floor(days / DAYS_PER_YEAR), 'year');
}

const SINCE_DAYS = 13;

export const formatSince = (iso: string, now = new Date()) =>
  relativeOr(iso, now, (_date, days) => spanSince(days), {
    format: relativeLong(),
    relativeDays: SINCE_DAYS,
  });

export const formatAgo = (iso: string, now = new Date()) =>
  relativeOr(iso, now, (_date, days) => spanSince(days));

const zonedParts = dateTimeFormat({
  timeZone: TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const bareWeekday = (weekday: string) => weekday.replace('.', '').replace('-feira', '');

interface InlineOption {
  inline?: boolean;
}

const sentenceCase = (text: string, { inline = false }: InlineOption = {}) =>
  inline ? text : capitalize(text);

function dayText(format: Intl.DateTimeFormat, instant: Date, options?: InlineOption): string {
  const parts = format.formatToParts(instant);
  return sentenceCase(
    parts.map((part) => (part.type === 'weekday' ? bareWeekday(part.value) : part.value)).join(''),
    options,
  );
}

const civilInstant = (iso: string) => utcDay(civilDateInSaoPaulo(new Date(iso)));

export function dayTile(iso: string): { weekday: string; day: string } {
  const part = partsOf(dayLabel(), civilInstant(iso));
  return { weekday: bareWeekday(part('weekday')), day: part('day') };
}

export const formatShortDay = (iso: string) => dayText(dayLabel(), civilInstant(iso));

export const whenText = (iso: string) =>
  intlText('date.when', { day: formatShortDay(iso), time: formatTime(iso) });

export const middayOf = (date: string) => `${date}T15:00:00.000Z`;

export const formatLongDay = (iso: string, options?: InlineOption) =>
  dayText(zonedParts(), new Date(iso), options);

const weekdayFormat = dateTimeFormat({ timeZone: 'UTC', weekday: 'long' });

const A_SUNDAY = '2023-01-01';

interface WeekdayOptions extends InlineOption {
  bare?: boolean;
}

export function weekdayName(weekday: number, { bare = false, ...options }: WeekdayOptions = {}): string {
  const name = weekdayFormat().format(utcDay(addDays(A_SUNDAY, weekday)));
  return sentenceCase(bare ? bareWeekday(name) : name, options);
}

const monthYear = dateTimeFormat({ timeZone: TIME_ZONE, month: 'long', year: 'numeric' });

const monthName = dateTimeFormat({ timeZone: 'UTC', month: 'long' });

export const formatMonthName = (date: string) => monthName().format(utcDay(date));

export const formatMonth = (iso: string) => capitalize(monthYear().format(new Date(iso)));

export function formatDuration(startsAt: string, endsAt: string): string {
  const minutes = Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / MINUTE_MS);
  return intlText(pluralWord(minutes, 'units.minute', 'units.minutes'), { value: String(minutes) });
}
