import { z } from 'zod';
import { WEEKDAYS } from '@constants/weekdays';
import { CLOSURE_KINDS } from '@components/closures/closure-display';
import { daysBetween, isCivilDate, todayInSaoPaulo, toSaoPauloLocal } from '@lib/date';
import { i18n } from '@lib/i18n';
import { isTimeOfDay, toMinutes } from '@lib/time-of-day';
import { phoneField } from '@lib/validation/account-fields';
import { boundedText } from '@lib/validation/text';
import type adminSettings from '@/locales/pt/adminSettings.json';
import type closures from '@/locales/pt/closures.json';
import { foldTerm, MAX_GLOSSARY_TERM, MAX_GLOSSARY_TERMS } from './glossary-entry';

type MessageKey = keyof typeof adminSettings.validation;

type RangeKey = Extract<MessageKey, `${string}ange`>;

const message = (key: MessageKey) => () => i18n.t(`adminSettings:validation.${key}`);

const rangeMessage = (key: RangeKey, min: number, max: number) => () =>
  i18n.t(`adminSettings:validation.${key}`, { min, max });

const wholeNumber = (min: number, max: number, error: () => string) =>
  z.number({ error }).int({ error }).min(min, { error }).max(max, { error });

const fiveMinuteSteps = (min: number, max: number) =>
  wholeNumber(min, max, rangeMessage('minutesRange', min, max)).refine((value) => value % 5 === 0, {
    error: message('multipleOfFive'),
  });

const catalogName = boundedText(2, 80, message('name'));

const blankOr = (schema: z.ZodType<string, string>) =>
  z
    .string()
    .trim()
    .pipe(z.union([z.literal(''), schema]));

const nameTranslation = z.object({ name: blankOr(catalogName) });

export const specialtySchema = z.object({
  name: catalogName,
  council: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3,10}$/, { error: message('council') }),
  appointmentDurationMin: fiveMinuteSteps(10, 240),
  isActive: z.boolean(),
  translations: nameTranslation,
});

const dayHours = z
  .object({ open: z.boolean(), start: z.string().trim(), end: z.string().trim() })
  .superRefine((day, context) => {
    if (!day.open) return;
    const startValid = isTimeOfDay(day.start) && day.start !== '24:00';
    if (!startValid) context.addIssue({ code: 'custom', path: ['start'], message: message('timeStart')() });
    if (!isTimeOfDay(day.end)) {
      context.addIssue({ code: 'custom', path: ['end'], message: message('timeEnd')() });
    } else if (startValid && toMinutes(day.start) >= toMinutes(day.end)) {
      context.addIssue({
        code: 'custom',
        path: ['end'],
        message: message('closeAfterOpen')(),
      });
    }
  });

export const unitSchema = z.object({
  name: catalogName,
  address: boundedText(5, 200, message('address')),
  phone: phoneField.refine((value) => value !== '', { error: message('phone') }),
  hours: z.array(dayHours).length(WEEKDAYS.length),
  isActive: z.boolean(),
  translations: nameTranslation,
});

const preparationNotes = z
  .string()
  .trim()
  .max(1000, { error: () => i18n.t('common:validation.maxLength', { max: 1000 }) });

export const examTypeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9_]{1,39}$/, { error: message('examCode') }),
  name: catalogName,
  kind: z.enum(['lab', 'imaging'], { error: message('examKind') }),
  durationMin: fiveMinuteSteps(5, 240),
  preparationNotes,
  isActive: z.boolean(),
  translations: z.object({ name: blankOr(catalogName), preparationNotes }),
});

export const offerSchema = z.object({
  examTypeId: z.string().min(1, { error: message('examType') }),
  capacityPerSlot: wholeNumber(1, 50, message('capacity')),
  isActive: z.boolean(),
});

export const policySchema = z.object({
  appointmentLateWindowHours: wholeNumber(0, 168, rangeMessage('hoursRange', 0, 168)),
  examLateWindowHours: wholeNumber(0, 168, rangeMessage('hoursRange', 0, 168)),
  maxReschedules: wholeNumber(0, 10, rangeMessage('range', 0, 10)),
  bookingHorizonDays: wholeNumber(1, 365, rangeMessage('daysRange', 1, 365)),
  minLeadMinutes: wholeNumber(0, 10080, rangeMessage('minutesRange', 0, 10080)),
  maxActiveBookings: wholeNumber(1, 50, rangeMessage('range', 1, 50)),
  maxActiveAppointments: wholeNumber(1, 50, rangeMessage('range', 1, 50)),
  maxActiveExams: wholeNumber(1, 50, rangeMessage('range', 1, 50)),
  reminderLeadHours: wholeNumber(1, 168, rangeMessage('hoursRange', 1, 168)),
  autoCompleteAfterHours: wholeNumber(1, 720, rangeMessage('hoursRange', 1, 720)),
  notificationRetentionDays: wholeNumber(7, 730, rangeMessage('daysRange', 7, 730)),
  auditRetentionDays: wholeNumber(30, 1825, rangeMessage('daysRange', 30, 1825)),
  maxDoctorSpecialties: wholeNumber(1, 10, rangeMessage('range', 1, 10)),
});

export const INTEGRATION_SCOPES = ['lab', 'signature'] as const;

export const integrationSchema = z.object({ name: catalogName, scope: z.enum(INTEGRATION_SCOPES) });

const announcementTitle = boundedText(1, 80, message('announcementTitle'));

const announcementBody = boundedText(1, 500, message('announcementBody'), { multiline: true });

export const announcementSchema = z
  .object({
    title: announcementTitle,
    body: announcementBody,
    severity: z.enum(['info', 'warning', 'critical']),
    audienceRoles: z.array(z.enum(['patient', 'doctor', 'admin'])).min(1, { error: message('audience') }),
    audienceUnitIds: z.array(z.string()),
    audienceSpecialtyIds: z.array(z.string()),
    startsAt: z.string(),
    endsAt: z.string(),
    translations: z.object({ title: blankOr(announcementTitle), body: blankOr(announcementBody) }),
  })
  .superRefine(({ startsAt, endsAt }, context) => {
    if (endsAt === '') return;
    if (startsAt === '' && endsAt <= toSaoPauloLocal(new Date().toISOString()))
      context.addIssue({ code: 'custom', path: ['endsAt'], message: message('endAfterNow')() });
    else if (startsAt !== '' && endsAt <= startsAt)
      context.addIssue({ code: 'custom', path: ['endsAt'], message: message('endAfterStart')() });
  });

const glossaryTermList = z
  .array(
    z.object({
      value: boundedText(1, MAX_GLOSSARY_TERM, message('glossaryTerm')).refine(
        (value) => /[\p{L}\p{N}]/u.test(value),
        { error: message('glossaryTerm') },
      ),
    }),
  )
  .min(1, { error: message('glossaryTerm') })
  .max(MAX_GLOSSARY_TERMS, { error: rangeMessage('range', 1, MAX_GLOSSARY_TERMS) })
  .superRefine((terms, context) => {
    const seen = new Set<string>();
    terms.forEach(({ value }, index) => {
      const folded = foldTerm(value);
      if (seen.has(folded))
        context.addIssue({ code: 'custom', path: [index, 'value'], message: message('glossaryRepeat')() });
      seen.add(folded);
    });
  });

export const glossarySchema = z.object({
  terms: z.object({ pt: glossaryTermList, en: glossaryTermList, es: glossaryTermList }),
});

export type UnitValues = z.infer<typeof unitSchema>;
export type ExamTypeValues = z.infer<typeof examTypeSchema>;
export type PolicyValues = z.infer<typeof policySchema>;
export type AnnouncementValues = z.infer<typeof announcementSchema>;

export const MAX_CLOSURE_DAYS = 60;

const closureMessage = (key: keyof typeof closures.validation) => () => i18n.t(`closures:validation.${key}`);

export const closureSchema = z
  .object({
    scope: z.enum(['all', 'some']),
    unitIds: z.array(z.string()),
    startsOn: z.string().refine(isCivilDate, { error: closureMessage('startsOn') }),
    endsOn: z.string().refine(isCivilDate, { error: closureMessage('endsOn') }),
    kind: z.enum(CLOSURE_KINDS),
    reason: boundedText(1, 200, closureMessage('reason')),
  })
  .superRefine(({ scope, unitIds, startsOn, endsOn }, context) => {
    if (scope === 'some' && unitIds.length === 0)
      context.addIssue({ code: 'custom', path: ['unitIds'], message: closureMessage('units')() });
    if (startsOn < todayInSaoPaulo())
      context.addIssue({ code: 'custom', path: ['startsOn'], message: closureMessage('startsOn')() });
    if (!isCivilDate(startsOn) || !isCivilDate(endsOn)) return;
    if (endsOn < startsOn)
      context.addIssue({ code: 'custom', path: ['endsOn'], message: closureMessage('endsOn')() });
    else if (daysBetween(startsOn, endsOn) >= MAX_CLOSURE_DAYS)
      context.addIssue({ code: 'custom', path: ['endsOn'], message: closureMessage('tooLong')() });
  });

export type ClosureValues = z.infer<typeof closureSchema>;
export type GlossaryValues = z.infer<typeof glossarySchema>;
