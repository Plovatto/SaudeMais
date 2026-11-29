import { useTranslation } from 'react-i18next';
import { LuKeyRound, LuLogOut } from 'react-icons/lu';
import { Button, SectionCard, SettingRow } from '@components/ui';
import { tile } from '@components/ui/styles';
import { passwordChangeText } from './profile-text';

export interface SecuritySectionProps {
  passwordChangedAt: string | null | undefined;
  onChangePassword: () => void;
  onLogout: () => void;
}

export function SecuritySection({ passwordChangedAt, onChangePassword, onLogout }: SecuritySectionProps) {
  const { t } = useTranslation(['profile', 'common']);
  return (
    <SectionCard title={t('security.title')}>
      <ul className="-my-2 flex flex-col">
        <SettingRow
          as="li"
          className="border-border gap-4 py-3.5 not-first:border-t"
          leading={
            <span aria-hidden className={tile}>
              <LuKeyRound />
            </span>
          }
          title={t('common:fields.password')}
          meta={passwordChangeText(passwordChangedAt)}
          trailing={
            <Button
              variant="secondary"
              size="sm"
              onClick={onChangePassword}
              aria-label={t('security.changeLabel')}
              aria-haspopup="dialog"
            >
              {t('security.change')}
            </Button>
          }
        />
        <SettingRow
          as="li"
          className="border-border gap-4 py-3.5 not-first:border-t"
          leading={
            <span aria-hidden className={tile}>
              <LuLogOut />
            </span>
          }
          title={t('common:account.signOut')}
          meta={t('security.signOutMeta')}
          trailing={
            <Button
              variant="danger-soft-outline"
              size="sm"
              onClick={onLogout}
              aria-label={t('common:account.signOut')}
              aria-haspopup="dialog"
            >
              {t('security.signOut')}
            </Button>
          }
        />
      </ul>
    </SectionCard>
  );
}
