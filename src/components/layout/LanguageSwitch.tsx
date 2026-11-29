import { useTranslation } from 'react-i18next';
import { LuLanguages } from 'react-icons/lu';
import { Menu } from '@components/ui';
import { currentLanguage, LANGUAGE_NAMES } from '@lib/i18n';
import { toolbarButton, type ToolbarTone } from './toolbar-button';
import { useLanguageItems } from './useLanguageItems';

export function LanguageSwitch({ tone = 'default' }: { tone?: ToolbarTone }) {
  const { t } = useTranslation();
  const items = useLanguageItems();
  return (
    <Menu
      label={t('language.choose')}
      items={items}
      panelClassName="min-w-48"
      trigger={({ ref, open: _open, ...props }) => (
        <button
          {...props}
          ref={ref}
          type="button"
          aria-label={t('language.current', { language: LANGUAGE_NAMES[currentLanguage()] })}
          className={toolbarButton(tone)}
        >
          <LuLanguages aria-hidden />
        </button>
      )}
    />
  );
}
