import { z } from 'zod';
import { i18n } from '@lib/i18n';
import { addYears, isDateWithin, todayInSaoPaulo, type DateLimits } from '@lib/date';
import {
  confirmationMatches,
  hasLettersAndNumbers,
  newPasswordFields,
  PASSWORD_MAX,
  PASSWORD_MAX_MESSAGE,
  personalDataBody,
  personalDataSchema,
  personalDataValues,
} from '@lib/validation/account-fields';
import type { ProfileBody } from './profile-api';

const currentPassword = z
  .string()
  .min(1, { error: () => i18n.t('profile:validation.currentRequired') })
  .max(PASSWORD_MAX, PASSWORD_MAX_MESSAGE);

export const passwordSchema = z
  .object({
    currentPassword,
    ...newPasswordFields,
  })
  .refine(...confirmationMatches)
  .refine((data) => hasLettersAndNumbers(data.password), {
    path: ['password'],
    error: () => i18n.t('profile:validation.lettersAndNumbers'),
  })
  .refine((data) => data.password !== data.currentPassword, {
    path: ['password'],
    error: () => i18n.t('profile:validation.differsFromCurrent'),
  });

export type PasswordValues = z.infer<typeof passwordSchema>;

export const deletionWord = () => i18n.t('privacy:dialog.word');

export const deletionSchema = z.object({
  currentPassword,
  confirmation: z.string().refine((value) => value.trim().toUpperCase() === deletionWord(), {
    error: () => i18n.t('privacy:validation.confirmation', { word: deletionWord() }),
  }),
});

export type DeletionValues = z.infer<typeof deletionSchema>;

export const MAX_AGE_YEARS = 120;

export function birthDateLimits(today = todayInSaoPaulo()): DateLimits {
  return { min: addYears(today, -MAX_AGE_YEARS), max: today };
}

export const profileSchema = personalDataSchema.extend({
  birthDate: z.string().refine((value) => value === '' || isDateWithin(value, birthDateLimits()), {
    error: () => i18n.t('profile:validation.birthDateRange', { years: MAX_AGE_YEARS }),
  }),
});

export type ProfileValues = z.infer<typeof profileSchema>;

interface ProfileData {
  fullName: string;
  phone: string | null;
  birthDate: string | null;
}

export const profileValues = (user: ProfileData): ProfileValues => ({
  ...personalDataValues(user),
  birthDate: user.birthDate ?? '',
});

export const profileBody = (values: ProfileValues, withBirthDate: boolean): ProfileBody => ({
  ...personalDataBody(values),
  ...(withBirthDate && { birthDate: values.birthDate || null }),
});
