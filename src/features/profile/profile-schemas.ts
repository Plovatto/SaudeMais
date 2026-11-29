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

export const passwordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { error: () => i18n.t('profile:validation.currentRequired') })
      .max(PASSWORD_MAX, PASSWORD_MAX_MESSAGE),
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
