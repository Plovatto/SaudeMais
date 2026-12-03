import { useTranslation } from 'react-i18next';
import { LuDownload } from 'react-icons/lu';
import { toolbarButton, type ToolbarTone } from './toolbar-button';
import { useInstallApp } from './useInstallApp';

export function InstallAppButton({ tone = 'default' }: { tone?: ToolbarTone }) {
  const { t } = useTranslation('pwa');
  const { mode, install, dialog } = useInstallApp();
  if (mode === 'hidden') return null;
  return (
    <>
      <button
        type="button"
        aria-label={t('install.title')}
        title={t('install.title')}
        aria-haspopup={mode === 'guide' ? 'dialog' : undefined}
        className={toolbarButton(tone)}
        onClick={install}
      >
        <LuDownload aria-hidden />
      </button>
      {dialog}
    </>
  );
}
