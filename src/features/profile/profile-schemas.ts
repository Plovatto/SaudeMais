import { z } from 'zod';
import { SEXES, type Sex } from '@constants/sexes';
import { formatCpf } from '@lib/cpf';
import { i18n } from '@lib/i18n';
import {
  birthDateField,
  confirmationMatches,
  cpfField,
  hasLettersAndNumbers,
  newPasswordFields,
  PASSWORD_MAX,
  PASSWORD_MAX_MESSAGE,
  personalDataBody,
  personalDataSchema,
  personalDataValues,
  sexField,
} from '@lib/validation/account-fields';
import type { ProfileBody } from '@lib/api/profile-api';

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

export const profileSchema = (withIdentity: boolean, cpfLocked: boolean) =>
  personalDataSchema.extend({
    cpf: withIdentity && !cpfLocked ? cpfField : z.string(),
    sex: withIdentity ? sexField : z.string(),
    birthDate: withIdentity ? birthDateField : z.string(),
  });

export type ProfileValues = z.input<ReturnType<typeof profileSchema>>;

interface ProfileData {
  fullName: string;
  phone: string | null;
  cpf: string | null;
  sex: Sex | null;
  birthDate: string | null;
}

export const profileValues = (user: ProfileData): ProfileValues => ({
  ...personalDataValues(user),
  cpf: user.cpf ? formatCpf(user.cpf) : '',
  sex: user.sex ?? '',
  birthDate: user.birthDate ?? '',
});

const isSex = (value: string): value is Sex => SEXES.some((sex) => sex === value);

export const profileBody = (
  values: ProfileValues,
  user: ProfileData,
  withIdentity: boolean,
): ProfileBody => ({
  ...personalDataBody(values),
  ...(withIdentity && {
    ...(!user.cpf && { cpf: values.cpf }),
    ...(isSex(values.sex) && { sex: values.sex }),
    birthDate: values.birthDate,
  }),
});
