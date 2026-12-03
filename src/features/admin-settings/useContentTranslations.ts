import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage, HTML_LANG, type Language } from '@lib/i18n';

export interface Translatable<F extends string> {
  sourceLocale: Language;
  translations: Partial<Record<Language, Partial<Record<F, string>>>>;
  staleTranslations: readonly { locale: Language; field: F }[];
}

export function useContentTranslations<F extends string>(item: Translatable<F> | null) {
  const { t } = useTranslation('adminSettings');
  const [locale] = useState(currentLanguage);
  const isStale = (field: F) =>
    item?.staleTranslations.some((entry) => entry.locale === locale && entry.field === field) ?? false;
  const textLanguage = (field: F, edited: boolean): Language =>
    !edited && item && item.translations[locale]?.[field] === undefined ? item.sourceLocale : locale;
  return {
    main: (field: F, fallback: string) =>
      item?.translations[locale]?.[field] ?? item?.translations[item.sourceLocale]?.[field] ?? fallback,
    mainProps: (field: F, edited: boolean | undefined, hint?: string) => ({
      lang: HTML_LANG[textLanguage(field, edited === true)],
      hint: !edited && isStale(field) ? t('translations.stale') : hint,
    }),
  };
}

export type ContentTranslations<F extends string> = ReturnType<typeof useContentTranslations<F>>;
