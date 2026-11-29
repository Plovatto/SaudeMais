import { useTranslation } from 'react-i18next';
import type { MenuItem } from '@components/ui';
import { useSelectLanguage } from '@features/profile/useLanguagePreference';
import { currentLanguage, HTML_LANG, LANGUAGE_NAMES, LANGUAGES } from '@lib/i18n';

export function useLanguageItems(group?: string): MenuItem[] {
  useTranslation();
  const select = useSelectLanguage();
  const current = currentLanguage();
  return LANGUAGES.map((language) => ({
    label: LANGUAGE_NAMES[language],
    lang: HTML_LANG[language],
    checked: language === current,
    icon: (
      <span className="grid size-[1em] place-items-center">
        <span className="text-[0.625rem] font-bold tracking-[0.04em]">{language.toUpperCase()}</span>
      </span>
    ),
    onSelect: () => select(language),
    ...(group !== undefined && { group }),
  }));
}
