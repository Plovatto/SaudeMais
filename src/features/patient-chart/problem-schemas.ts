import { z } from 'zod';
import { endAfter, pastDate } from '@components/clinical-lists/clinical-schemas';
import type { IcdCode, Problem } from '@components/clinical-lists/clinical-types';
import { i18n } from '@lib/i18n';
import type { ProblemBody, ProblemChanges } from './clinical-api';

export const VERIFICATIONS = ['hypothesis', 'confirmed'] as const;

export const problemSchema = z
  .object({
    icd: z.custom<IcdCode | null>().refine((value) => Boolean(value), {
      error: () => i18n.t('clinicalLists:validation.icd'),
    }),
    verification: z.enum(VERIFICATIONS),
    onsetOn: pastDate,
    resolved: z.boolean(),
    resolvedOn: pastDate,
  })
  .refine((values) => !values.resolved || endAfter(values.onsetOn, values.resolvedOn), {
    path: ['resolvedOn'],
    error: () => i18n.t('clinicalLists:validation.order'),
  });

export type ProblemValues = z.infer<typeof problemSchema>;

export const problemValues = (problem: Problem | null): ProblemValues => ({
  icd: problem?.icd ?? null,
  verification: problem?.verification ?? 'confirmed',
  onsetOn: problem?.onsetOn ?? '',
  resolved: problem?.clinicalStatus === 'resolved',
  resolvedOn: problem?.resolvedOn ?? '',
});

export const problemBody = (values: ProblemValues, originAppointmentId?: string): ProblemBody => ({
  icdCodeId: values.icd?.id ?? '',
  verification: values.verification,
  ...(values.onsetOn && { onsetOn: values.onsetOn }),
  ...(originAppointmentId && { originAppointmentId }),
});

export const problemChanges = (values: ProblemValues): ProblemChanges => ({
  verification: values.verification,
  onsetOn: values.onsetOn || null,
  clinicalStatus: values.resolved ? 'resolved' : 'active',
  ...(values.resolved && values.resolvedOn && { resolvedOn: values.resolvedOn }),
});
