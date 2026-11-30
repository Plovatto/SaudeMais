import { z } from 'zod';
import { SEXES } from '@constants/sexes';
import { isValidCpf } from '@lib/cpf';
import { addYears, isDateWithin, todayInSaoPaulo, type DateLimits } from '@lib/date';
import { i18n } from '@lib/i18n';
import { formatPhone } from '@lib/phone';
import { boundedText } from './text';

const E164 = /^\+[1-9][0-9]{9,14}$/;

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (value.startsWith('+')) return `+${digits}`;
  return digits.length === 10 || digits.length === 11 ? `+55${digits}` : `+${digits}`;
}

export const emailField = z
  .string()
  .trim()
  .min(1, { error: () => i18n.t('common:validation.emailRequired') })
  .pipe(
    z
      .email({ error: () => i18n.t('common:validation.emailInvalid') })
      .max(254, { error: () => i18n.t('common:validation.emailMax') }),
  );

export const fullNameField = boundedText(2, 120, () => i18n.t('common:validation.fullName'), {
  controlMessage: () => i18n.t('common:validation.nameControl'),
});

export const phoneField = z
  .string()
  .trim()
  .refine((value) => value === '' || E164.test(normalizePhone(value)), {
    error: () => i18n.t('common:validation.phoneInvalid'),
  });

export const personalDataSchema = z.object({ fullName: fullNameField, phone: phoneField });

export type PersonalDataValues = z.infer<typeof personalDataSchema>;

export const personalDataValues = (user: { fullName: string; phone: string | null }): PersonalDataValues => ({
  fullName: user.fullName,
  phone: user.phone ? formatPhone(user.phone) : '',
});

export const personalDataBody = ({ fullName, phone }: PersonalDataValues) => ({
  fullName,
  phone: phone === '' ? null : phone,
});

export const MAX_AGE_YEARS = 120;

export function birthDateLimits(today = todayInSaoPaulo()): DateLimits {
  return { min: addYears(today, -MAX_AGE_YEARS), max: today };
}

export const cpfField = z
  .string()
  .trim()
  .min(1, { error: () => i18n.t('identity:validation.cpfRequired') })
  .refine(isValidCpf, { error: () => i18n.t('identity:validation.cpfInvalid') });

const sexRequired = { error: () => i18n.t('identity:validation.sexRequired') };

export const sexField = z.string().min(1, sexRequired).pipe(z.enum(SEXES, sexRequired));

export const birthDateField = z
  .string()
  .min(1, { error: () => i18n.t('identity:validation.birthDateRequired') })
  .refine((value) => isDateWithin(value, birthDateLimits()), {
    error: () => i18n.t('identity:validation.birthDateRange', { years: MAX_AGE_YEARS }),
  });

export const identityFields = { cpf: cpfField, sex: sexField, birthDate: birthDateField };

export const hasLettersAndNumbers = (value: string) => /[A-Za-z]/.test(value) && /[0-9]/.test(value);

export const PASSWORD_MIN = 8;

export const PASSWORD_MAX = 128;

export const PASSWORD_MAX_MESSAGE = {
  error: () => i18n.t('common:validation.passwordMax', { max: PASSWORD_MAX }),
};

export const newPasswordFields = {
  password: z
    .string()
    .min(PASSWORD_MIN, { error: () => i18n.t('common:validation.passwordMin', { min: PASSWORD_MIN }) })
    .max(PASSWORD_MAX, PASSWORD_MAX_MESSAGE),
  passwordConfirmation: z.string().min(1, { error: () => i18n.t('common:validation.confirmationRequired') }),
};

type Confirmation = { password: string; passwordConfirmation: string };

export const confirmationMatches: [(data: Confirmation) => boolean, { path: string[]; error: () => string }] =
  [
    (data) => data.password === data.passwordConfirmation,
    { path: ['passwordConfirmation'], error: () => i18n.t('common:validation.confirmationMismatch') },
  ];
