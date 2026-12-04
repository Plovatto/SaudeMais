import type { DefaultValues } from 'react-hook-form';
import { z } from 'zod';
import { isCivilDate, todayInSaoPaulo } from '@lib/date';
import { i18n } from '@lib/i18n';
import { boundedText } from '@lib/validation/text';
import type { Allergy, AllergyBody, Medication, MedicationBody, MedicationChanges } from './clinical-types';

export const ALLERGY_CATEGORIES = ['medication', 'food', 'environment', 'other'] as const;
export const ALLERGY_SEVERITIES = ['mild', 'moderate', 'severe'] as const;
export const VERIFICATIONS = ['hypothesis', 'confirmed'] as const;
export const LIMITS = { substance: 120, reaction: 500, name: 120, dose: 60, instructions: 300 } as const;

const tooLong = (max: number) => () => i18n.t('common:validation.maxLength', { max });

const required = (key: 'substance' | 'name', max: number) =>
  boundedText(1, max, () => i18n.t(`clinicalLists:validation.${key}`, { max }));

const optional = (max: number) => boundedText(0, max, tooLong(max));

export const pastDate = z
  .string()
  .trim()
  .refine((value) => value === '' || isCivilDate(value), {
    error: () => i18n.t('clinicalLists:validation.date'),
  })
  .refine((value) => value === '' || value <= todayInSaoPaulo(), {
    error: () => i18n.t('clinicalLists:validation.future'),
  });

export const endAfter = (start: string, end: string) => !start || !end || end >= start;

export const allergySchema = z.object({
  substance: required('substance', LIMITS.substance),
  category: z.enum(ALLERGY_CATEGORIES, { error: () => i18n.t('clinicalLists:validation.category') }),
  severity: z.enum(ALLERGY_SEVERITIES, { error: () => i18n.t('clinicalLists:validation.severity') }),
  reaction: optional(LIMITS.reaction),
});

export type AllergyValues = z.infer<typeof allergySchema>;

export const allergyValues = (allergy: Allergy | null): DefaultValues<AllergyValues> => ({
  substance: allergy?.substance ?? '',
  ...(allergy && { category: allergy.category, severity: allergy.severity }),
  reaction: allergy?.reaction ?? '',
});

export const allergyBody = ({ reaction, ...values }: AllergyValues): AllergyBody => ({
  ...values,
  ...(reaction && { reaction }),
});

export const medicationSchema = z
  .object({
    name: required('name', LIMITS.name),
    dose: optional(LIMITS.dose),
    instructions: optional(LIMITS.instructions),
    startedOn: pastDate,
    stopped: z.boolean(),
    stoppedOn: pastDate,
  })
  .refine((values) => !values.stopped || endAfter(values.startedOn, values.stoppedOn), {
    path: ['stoppedOn'],
    error: () => i18n.t('clinicalLists:validation.order'),
  });

export type MedicationValues = z.infer<typeof medicationSchema>;

export const medicationValues = (medication: Medication | null): MedicationValues => ({
  name: medication?.name ?? '',
  dose: medication?.dose ?? '',
  instructions: medication?.instructions ?? '',
  startedOn: medication?.startedOn ?? '',
  stopped: medication?.status === 'stopped',
  stoppedOn: medication?.stoppedOn ?? '',
});

export const medicationBody = ({
  name,
  dose,
  instructions,
  startedOn,
}: MedicationValues): MedicationBody => ({
  name,
  ...(dose && { dose }),
  ...(instructions && { instructions }),
  ...(startedOn && { startedOn }),
});

export const medicationChanges = (values: MedicationValues): MedicationChanges => ({
  name: values.name,
  dose: values.dose,
  instructions: values.instructions,
  startedOn: values.startedOn || null,
  status: values.stopped ? 'stopped' : 'in_use',
  ...(values.stopped && values.stoppedOn && { stoppedOn: values.stoppedOn }),
});
