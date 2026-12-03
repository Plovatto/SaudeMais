import { useTranslation } from 'react-i18next';
import { useInstallApp } from '@components/layout/useInstallApp';
import { Button, SectionCard, SettingRow } from '@components/ui';

export function InstallAppSection() {
  const { t } = useTranslation('pwa');
  const { mode, install, dialog } = useInstallApp();
  if (mode === 'hidden') return null;
  const guide = mode === 'guide';
  return (
    <>
      <SectionCard title={t('install.section')}>
        <SettingRow
          className="gap-4"
          title={t('install.title')}
          meta={t('install.meta')}
          trailing={
            <Button
              variant="secondary"
              size="sm"
              aria-haspopup={guide ? 'dialog' : undefined}
              onClick={install}
            >
              {t(guide ? 'install.iosAction' : 'install.action')}
            </Button>
          }
        />
      </SectionCard>
      {dialog}
    </>
  );
}
