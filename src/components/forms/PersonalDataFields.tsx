import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuPhone, LuUser } from 'react-icons/lu';
import { Input, type InputProps } from '@components/ui';

export interface PersonalDataFieldsProps {
  fullName: UseFormRegisterReturn;
  phone: UseFormRegisterReturn;
  errors: { fullName?: string | undefined; phone?: string | undefined };
  locked?: boolean;
  ownAccount: boolean;
  phoneHint?: string;
}

export function PersonalDataFields({
  fullName,
  phone,
  errors,
  locked,
  ownAccount,
  phoneHint,
}: PersonalDataFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Input
        label={t('fields.fullName')}
        autoComplete={ownAccount ? 'name' : 'off'}
        placeholder={t(ownAccount ? 'fields.fullNamePlaceholder' : 'fields.otherFullNamePlaceholder')}
        icon={<LuUser />}
        disabled={locked}
        error={errors.fullName}
        {...fullName}
      />
      <Input
        label={t('fields.phone')}
        type="tel"
        autoComplete={ownAccount ? 'tel' : 'off'}
        inputMode="tel"
        placeholder={t('fields.phonePlaceholder')}
        hint={phoneHint ?? t('fields.phoneHint')}
        icon={<LuPhone />}
        disabled={locked}
        error={errors.phone}
        {...phone}
      />
    </>
  );
}

export interface ReadOnlyEmailFieldProps extends Pick<InputProps, 'icon' | 'end'> {
  email: string;
  hint: string;
}

export function ReadOnlyEmailField({ email, ...props }: ReadOnlyEmailFieldProps) {
  const { t } = useTranslation();
  return <Input label={t('fields.email')} type="email" value={email} readOnly {...props} />;
}
