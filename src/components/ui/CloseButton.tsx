import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { IconButton, type IconButtonProps } from './IconButton';

export function CloseButton({
  label,
  ...props
}: Omit<IconButtonProps, 'label' | 'icon'> & { label?: string }) {
  const { t } = useTranslation();
  return <IconButton label={label ?? t('actions.close')} icon={<LuX />} {...props} />;
}
