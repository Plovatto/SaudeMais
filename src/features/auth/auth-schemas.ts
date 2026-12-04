import { z } from 'zod';
import { i18n } from '@lib/i18n';
import {
  confirmationMatches,
  emailField,
  fullNameField,
  identityFields,
  newPasswordFields,
  PASSWORD_MAX,
  PASSWORD_MAX_MESSAGE,
  phoneField,
} from '@lib/validation/account-fields';

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, { error: () => i18n.t('auth:validation.passwordRequired') })
    .max(PASSWORD_MAX, PASSWORD_MAX_MESSAGE),
  remember: z.boolean(),
});

export const registerSchema = z
  .object({
    fullName: fullNameField,
    email: emailField,
    phone: phoneField,
    ...identityFields,
    ...newPasswordFields,
    acceptTerms: z.boolean().refine(Boolean, { error: () => i18n.t('auth:validation.acceptTerms') }),
  })
  .refine(...confirmationMatches);

export const emailLinkSchema = z.object({ email: emailField });

export const resetPasswordSchema = z.object(newPasswordFields).refine(...confirmationMatches);

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.input<typeof registerSchema>;
export type RegisterBody = z.output<typeof registerSchema>;
export type EmailLinkValues = z.infer<typeof emailLinkSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
