import type { TFunction } from 'i18next';
import { z } from 'zod';
import { NOTE_KEYS, type NoteKey } from '@constants/visit-record';
import { VERIFICATIONS } from '@components/clinical-lists/clinical-schemas';
import type { IcdCode } from '@components/clinical-lists/clinical-types';
import type { BodyOf } from '@lib/api/api-fetch';
import type { HealthMetricsInput } from '@lib/api/models';
import { optionalNumber } from '@lib/validation/optional-number';
import { freeText } from '@lib/validation/text';

const LIMITS = {
  systolic: { min: 50, max: 300 },
  diastolic: { min: 30, max: 200 },
  weightKg: { min: 1, max: 500 },
};

export const metricsSchema = (t: TFunction<'doctorAgenda'>) =>
  z.object({
    metrics: z
      .object({
        systolic: optionalNumber({
          ...LIMITS.systolic,
          format: t('complete.errors.systolicFormat'),
          range: t('complete.errors.systolicRange', LIMITS.systolic),
        }),
        diastolic: optionalNumber({
          ...LIMITS.diastolic,
          format: t('complete.errors.diastolicFormat'),
          range: t('complete.errors.diastolicRange', LIMITS.diastolic),
        }),
        weightKg: optionalNumber({
          ...LIMITS.weightKg,
          decimals: 2,
          format: t('complete.errors.weightFormat'),
          precision: t('complete.errors.weightPrecision'),
          range: t('complete.errors.weightRange', LIMITS.weightKg),
        }),
      })
      .superRefine(
        ({ systolic, diastolic }, ctx) => {
          if (systolic === undefined && diastolic !== undefined)
            ctx.addIssue({
              code: 'custom',
              path: ['systolic'],
              message: t('complete.errors.systolicMissing'),
            });
          else if (systolic !== undefined && diastolic === undefined)
            ctx.addIssue({
              code: 'custom',
              path: ['diastolic'],
              message: t('complete.errors.diastolicMissing'),
            });
          else if (typeof systolic === 'number' && typeof diastolic === 'number' && systolic <= diastolic)
            ctx.addIssue({
              code: 'custom',
              path: ['systolic'],
              message: t('complete.errors.pressureOrder'),
            });
        },
        { when: () => true },
      )
      .transform(({ systolic, diastolic, weightKg }): HealthMetricsInput | undefined => {
        const metrics = {
          ...(systolic !== undefined && diastolic !== undefined && { systolic, diastolic }),
          ...(weightKg !== undefined && { weightKg }),
        };
        return Object.keys(metrics).length > 0 ? metrics : undefined;
      }),
  });

export type VisitRecordInput = NonNullable<BodyOf<'/api/appointments/{id}/complete', 'post'>['record']>;

export type ClinicalNoteInput = BodyOf<'/api/appointments/{id}/record/note', 'patch'>;

export const NOTE_LIMITS = {
  chiefComplaint: 2000,
  findings: 4000,
  assessment: 4000,
  plan: 4000,
  patientInstructions: 2000,
} as const;

export const STEPS = ['metrics', 'note', 'exams', 'followUp'] as const;

export type StepName = (typeof STEPS)[number];

export const PRIVATE_NOTE_KEYS = NOTE_KEYS.filter((key) => key !== 'patientInstructions');

export const REQUEST_NOTE_MAX = 500;
export const ADDENDUM_MAX = 2000;
export const MAX_EXAM_REQUESTS = 10;
export const MAX_DIAGNOSES = 3;
export const FOLLOW_UP_DAYS = { min: 7, max: 365 } as const;
export const FOLLOW_UP_PRESETS = ['7', '15', '30', '60', '90'] as const;
export const CUSTOM_DAYS = 'custom';

export type FollowUpChoice = '' | (typeof FOLLOW_UP_PRESETS)[number] | typeof CUSTOM_DAYS;

const DAYS = /^\d+$/;

export const noteShape = () =>
  Object.fromEntries(NOTE_KEYS.map((key) => [key, freeText(NOTE_LIMITS[key])])) as Record<
    NoteKey,
    ReturnType<typeof freeText>
  >;

export const diagnosesShape = () =>
  z
    .array(
      z.object({
        icd: z.custom<IcdCode>(),
        verification: z.enum(VERIFICATIONS),
        addToProblems: z.boolean().nullable(),
      }),
    )
    .max(MAX_DIAGNOSES);

export type DiagnosisValue = z.infer<ReturnType<typeof diagnosesShape>>[number];

export const diagnosesBody = (diagnoses: DiagnosisValue[]) =>
  diagnoses.map(({ icd, verification, addToProblems }) => ({
    icdCodeId: icd.id,
    verification,
    addToProblems: addToProblems === true,
  }));

const emptyNote: Record<NoteKey, string> = {
  chiefComplaint: '',
  findings: '',
  assessment: '',
  plan: '',
  patientInstructions: '',
};

export const filledNoteTexts = (note: Partial<Record<NoteKey, string | null>> | null | undefined) =>
  NOTE_KEYS.flatMap((key) => {
    const text = note?.[key];
    return text ? [{ key, text }] : [];
  });

export const filledNote = (note: Record<NoteKey, string>) => {
  const filled = Object.fromEntries(NOTE_KEYS.filter((key) => note[key]).map((key) => [key, note[key]]));
  return Object.keys(filled).length > 0 ? filled : undefined;
};

const followUpSchema = (t: TFunction<'visitRecord'>) =>
  z
    .object({
      choice: z.string(),
      customDays: z.string().trim(),
      note: freeText(REQUEST_NOTE_MAX),
    })
    .superRefine(({ choice, customDays }, ctx) => {
      if (choice !== CUSTOM_DAYS) return;
      const message = !DAYS.test(customDays)
        ? t('errors.daysFormat')
        : Number(customDays) < FOLLOW_UP_DAYS.min || Number(customDays) > FOLLOW_UP_DAYS.max
          ? t('errors.daysRange', FOLLOW_UP_DAYS)
          : null;
      if (message) ctx.addIssue({ code: 'custom', path: ['customDays'], message });
    })
    .transform(({ choice, customDays, note }) => {
      if (!choice) return undefined;
      const inDays = Number(choice === CUSTOM_DAYS ? customDays : choice);
      return { inDays, ...(note && { note }) };
    });

export const recordSchema = (t: TFunction<'visitRecord'>) =>
  z
    .object({
      note: z
        .object({ ...noteShape(), diagnoses: diagnosesShape() })
        .refine(({ diagnoses, ...texts }) => diagnoses.length === 0 || filledNote(texts) !== undefined, {
          message: t('errors.diagnosesNeedText'),
          path: ['assessment'],
        }),
      examRequests: z
        .array(z.object({ examTypeId: z.string(), note: freeText(REQUEST_NOTE_MAX) }))
        .max(MAX_EXAM_REQUESTS),
      followUp: followUpSchema(t),
    })
    .transform(({ note, examRequests, followUp }): VisitRecordInput | undefined => {
      const { diagnoses, ...texts } = note;
      const filled = filledNote(texts);
      const record = {
        ...(filled && {
          note: { ...filled, ...(diagnoses.length > 0 && { diagnoses: diagnosesBody(diagnoses) }) },
        }),
        ...(examRequests.length > 0 && {
          examRequests: examRequests.map(({ examTypeId, note: text }) => ({
            examTypeId,
            ...(text && { note: text }),
          })),
        }),
        ...(followUp && { followUp }),
      };
      return Object.keys(record).length > 0 ? record : undefined;
    });

export const emptyRecord = {
  note: { ...emptyNote, diagnoses: [] as DiagnosisValue[] },
  examRequests: [] as { examTypeId: string; note: string }[],
  followUp: { choice: '' as FollowUpChoice, customDays: '', note: '' },
};

export const noteFields = [
  ...NOTE_KEYS.map((key) => `record.note.${key}` as const),
  'record.note.diagnoses' as const,
];

export const RECORD_ALIASES = {
  'record.followUp.inDays': 'record.followUp.customDays',
  diagnoses: 'record.note.diagnoses',
} as const;

export const completeSchema = (doctor: TFunction<'doctorAgenda'>, visit: TFunction<'visitRecord'>) =>
  metricsSchema(doctor).extend({ record: recordSchema(visit) });

export type CompleteSchema = ReturnType<typeof completeSchema>;

export type CompleteValues = z.input<CompleteSchema>;

export type CompleteOutput = z.output<CompleteSchema>;
