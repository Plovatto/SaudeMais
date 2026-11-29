import { useTranslation } from 'react-i18next';
import { LuMail } from 'react-icons/lu';
import { Input, type InputProps } from '@components/ui';

export function EmailInput(props: Omit<InputProps, 'label' | 'type' | 'icon' | 'inputMode'>) {
  const { t } = useTranslation();
  return (
    <Input
      label={t('fields.email')}
      type="email"
      inputMode="email"
      autoComplete="email"
      placeholder={t('fields.emailPlaceholder')}
      icon={<LuMail />}
      {...props}
    />
  );
}
