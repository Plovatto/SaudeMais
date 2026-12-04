import { z } from 'zod';
import { addDays, fromSaoPauloLocal, isDateWithin, toSaoPauloLocal, type DateLimits } from '@lib/date';
import { i18n } from '@lib/i18n';
import { boundedText } from '@lib/validation/text';
import type { IssueDocumentBody } from './documents-api';

export const LIMITS = {
  items: { min: 1, max: 20 },
  medication: 120,
  dosage: 120,
  instructions: 300,
  quantity: 60,
  itemDays: { min: 1, max: 365 },
  days: { min: 1, max: 90 },
  certificateNote: 500,
  declarationNote: 300,
  reason: 300,
  startWindowDays: 30,
  patientAge: { min: 0, max: 130 },
  patientAddress: { min: 5, max: 200 },
} as const;

export const PRESCRIPTION_TYPES = ['simple', 'antimicrobial', 'special_control'] as const;
export type PrescriptionType = (typeof PRESCRIPTION_TYPES)[number];
export const PATIENT_SEXES = ['female', 'male'] as const;
export type PatientSex = (typeof PATIENT_SEXES)[number];
export const PRESCRIPTION_VALIDITY_DAYS: Record<PrescriptionType, number | null> = {
  simple: null,
  antimicrobial: 10,
  special_control: 30,
};
const WHOLE_NUMBER_PATTERN = /^\d{1,3}$/;

const CID_PATTERN = /^[A-Z][0-9]{2}(\.[0-9A-Z]{1,2})?$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

const optional = (max: number) =>
  boundedText(0, max, () => i18n.t('common:validation.maxLength', { max }), { multiline: true });

const toOptional = (value: string) => value || null;

export const emptyItem = { medication: '', dosage: '', quantity: '', days: '', instructions: '' };

export const prescriptionSchema = z
  .object({
    type: z.enum(PRESCRIPTION_TYPES),
    patientAge: z.string().trim(),
    patientSex: z.enum(PATIENT_SEXES).or(z.literal('')),
    patientAddress: z.string().trim(),
    items: z
      .array(
        z.object({
          medication: boundedText(1, LIMITS.medication, () =>
            i18n.t('documents:errors.medication', { max: LIMITS.medication }),
          ),
          dosage: boundedText(1, LIMITS.dosage, () =>
            i18n.t('documents:errors.dosage', { max: LIMITS.dosage }),
          ),
          quantity: optional(LIMITS.quantity),
          days: z
            .string()
            .trim()
            .refine(
              (value) =>
                value === '' ||
                (WHOLE_NUMBER_PATTERN.test(value) &&
                  Number(value) >= LIMITS.itemDays.min &&
                  Number(value) <= LIMITS.itemDays.max),
              { error: () => i18n.t('documents:errors.itemDays', LIMITS.itemDays) },
            ),
          instructions: optional(LIMITS.instructions),
        }),
      )
      .min(LIMITS.items.min, { error: () => i18n.t('documents:errors.items') })
      .max(LIMITS.items.max, { error: () => i18n.t('documents:errors.itemsMax', { max: LIMITS.items.max }) }),
  })
  .superRefine(({ type, patientAge, patientSex, patientAddress }, context) => {
    const issue = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message });
    if (type === 'antimicrobial') {
      const age = Number(patientAge);
      if (!WHOLE_NUMBER_PATTERN.test(patientAge) || age > LIMITS.patientAge.max) {
        issue('patientAge', i18n.t('documents:errors.patientAge', LIMITS.patientAge));
      }
      if (!patientSex) issue('patientSex', i18n.t('documents:errors.patientSex'));
    }
    const addressLength = [...patientAddress].length;
    if (
      type === 'special_control' &&
      (addressLength < LIMITS.patientAddress.min || addressLength > LIMITS.patientAddress.max)
    ) {
      issue('patientAddress', i18n.t('documents:errors.patientAddress', LIMITS.patientAddress));
    }
  });

export type PrescriptionValues = z.input<typeof prescriptionSchema>;

const typeFieldsOf = ({
  type,
  patientAge,
  patientSex,
  patientAddress,
}: z.output<typeof prescriptionSchema>) => {
  if (type === 'antimicrobial' && patientSex) return { type, patientAge: Number(patientAge), patientSex };
  if (type === 'special_control') return { type, patientAddress };
  return { type: 'simple' as const };
};

export const toPrescriptionBody = (values: z.output<typeof prescriptionSchema>): IssueDocumentBody => ({
  kind: 'prescription',
  content: {
    ...typeFieldsOf(values),
    items: values.items.map(({ medication, dosage, quantity, days, instructions }) => ({
      medication,
      dosage,
      quantity: toOptional(quantity),
      ...(days && { days: Number(days) }),
      instructions: toOptional(instructions),
    })),
  },
});

export const certificateLimits = (appointmentDay: string): DateLimits => ({
  min: appointmentDay,
  max: addDays(appointmentDay, LIMITS.startWindowDays),
});

export const certificateSchema = (appointmentDay: string) =>
  z
    .object({
      startDate: z.string().refine((value) => isDateWithin(value, certificateLimits(appointmentDay)), {
        error: () => i18n.t('documents:errors.startDate', { days: LIMITS.startWindowDays }),
      }),
      days: z
        .number()
        .int()
        .min(LIMITS.days.min, { error: () => i18n.t('documents:errors.days', LIMITS.days) })
        .max(LIMITS.days.max, { error: () => i18n.t('documents:errors.days', LIMITS.days) }),
      includeCid: z.boolean(),
      cid: z.string().trim().toUpperCase(),
      note: optional(LIMITS.certificateNote),
    })
    .superRefine(({ includeCid, cid }, context) => {
      if (!includeCid) return;
      if (!cid)
        context.addIssue({ code: 'custom', path: ['cid'], message: i18n.t('documents:errors.cidRequired') });
      else if (!CID_PATTERN.test(cid))
        context.addIssue({ code: 'custom', path: ['cid'], message: i18n.t('documents:errors.cidFormat') });
    });

export type CertificateValues = z.input<ReturnType<typeof certificateSchema>>;

export const toCertificateBody = ({
  startDate,
  days,
  includeCid,
  cid,
  note,
}: z.output<ReturnType<typeof certificateSchema>>): IssueDocumentBody => ({
  kind: 'certificate',
  content: { startDate, days, includeCid, cid: includeCid ? cid : null, note: toOptional(note) },
});

export const timeOf = (iso: string) => toSaoPauloLocal(iso).slice(11);

export const endTimeOf = (iso: string) => {
  const time = timeOf(iso);
  return time === '00:00' ? '' : time;
};

export const declarationSchema = z
  .object({
    start: z.string().regex(TIME_PATTERN, { error: () => i18n.t('documents:errors.time') }),
    end: z.string().regex(TIME_PATTERN, { error: () => i18n.t('documents:errors.time') }),
    note: optional(LIMITS.declarationNote),
  })
  .refine(({ start, end }) => !TIME_PATTERN.test(start) || !TIME_PATTERN.test(end) || end > start, {
    path: ['end'],
    error: () => i18n.t('documents:errors.endAfterStart'),
  });

export type DeclarationValues = z.input<typeof declarationSchema>;

export const toDeclarationBody = (
  appointmentDay: string,
  { start, end, note }: z.output<typeof declarationSchema>,
): IssueDocumentBody => ({
  kind: 'attendance_declaration',
  content: {
    startsAt: fromSaoPauloLocal(`${appointmentDay}T${start}`),
    endsAt: fromSaoPauloLocal(`${appointmentDay}T${end}`),
    note: toOptional(note),
  },
});

export const revokeSchema = z.object({
  reason: boundedText(1, LIMITS.reason, () => i18n.t('documents:errors.reason', { max: LIMITS.reason }), {
    multiline: true,
  }),
});

export type RevokeValues = z.input<typeof revokeSchema>;
