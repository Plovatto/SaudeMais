import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PasswordInput } from '@components/ui';
import { PASSWORD_MIN } from '@lib/validation/account-fields';

export interface NewPasswordFieldsProps {
  password: UseFormRegisterReturn;
  confirmation: UseFormRegisterReturn;
  errors: { password?: string | undefined; confirmation?: string | undefined };
  variant?: 'create' | 'change';
  disabled?: boolean;
  showHint?: boolean;
}

export function NewPasswordFields({
  password,
  confirmation,
  errors,
  variant = 'change',
  disabled,
  showHint = true,
}: NewPasswordFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <PasswordInput
        label={t(`newPassword.${variant}.password`)}
        placeholder={t(`newPassword.${variant}.passwordPlaceholder`)}
        autoComplete="new-password"
        hint={showHint ? t('newPassword.hint', { min: PASSWORD_MIN }) : undefined}
        disabled={disabled}
        error={errors.password}
        {...password}
      />
      <PasswordInput
        label={t(`newPassword.${variant}.confirmation`)}
        placeholder={t(`newPassword.${variant}.confirmationPlaceholder`)}
        autoComplete="new-password"
        disabled={disabled}
        error={errors.confirmation}
        {...confirmation}
      />
    </>
  );
}
