import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage, HTML_LANG, type Language } from '@lib/i18n';
import { isDirty, type DirtyFlags } from './dirty-values';

type Texts<F extends string> = Record<F, string>;

type LocaleTexts<F extends string, Text> = Partial<Record<Language, Partial<Record<F, Text>>>>;

export interface Translatable<F extends string> {
  sourceLocale: Language;
  translations: LocaleTexts<F, string>;
  staleTranslations: readonly { locale: Language; field: F }[];
}

export interface TranslationsBody<F extends string> {
  translations?: LocaleTexts<F, string | null>;
}

const otherLanguage = (language: Language): Language => (language === 'pt' ? 'en' : 'pt');

const flagsAt = (dirty: DirtyFlags, key: string): DirtyFlags => {
  const flags = dirty[key];
  return typeof flags === 'object' && flags !== null ? (flags as DirtyFlags) : {};
};

const textsOf = <F extends string, Text>(fields: readonly F[], textOf: (field: F) => Text) =>
  Object.fromEntries(fields.map((field) => [field, textOf(field)])) as Record<F, Text>;

export function useContentTranslations<F extends string>(item: Translatable<F> | null, fields: readonly F[]) {
  const { t } = useTranslation('adminSettings');
  const [locale] = useState(currentLanguage);
  const [kept, setKept] = useState<ReadonlySet<F>>(() => new Set());
  const other = otherLanguage(locale);
  const isStale = (field: F, language: Language) =>
    item?.staleTranslations.some((entry) => entry.locale === language && entry.field === field) ?? false;
  const textLanguage = (field: F, edited: boolean): Language =>
    !edited && item && item.translations[locale]?.[field] === undefined ? item.sourceLocale : locale;
  const isOriginal = item?.sourceLocale === other;
  return {
    locale,
    other,
    isOriginal,
    main: (field: F, fallback: string) =>
      item?.translations[locale]?.[field] ?? item?.translations[item.sourceLocale]?.[field] ?? fallback,
    defaults: textsOf(fields, (field) => item?.translations[other]?.[field] ?? ''),
    aliases: Object.fromEntries(
      fields.map((field) => [`translations.${other}.${field}`, `translations.${field}` as const]),
    ),
    isStale,
    isKept: (field: F) => kept.has(field),
    keep: (field: F) => setKept((current) => new Set(current).add(field)),
    hasKept: kept.size > 0,
    mainProps: (field: F, edited: boolean | undefined, hint?: string) => ({
      lang: HTML_LANG[textLanguage(field, edited === true)],
      hint: !edited && isStale(field, locale) ? t('translations.stale') : hint,
    }),
    textLanguage,
    withTranslations: <V extends Texts<F> & { translations: Texts<F> }>(
      input: V,
      dirty: DirtyFlags,
    ): Omit<V, 'translations'> & TranslationsBody<F> => {
      const { translations, ...values } = input;
      const flags = flagsAt(dirty, 'translations');
      const changed = fields.filter(
        (field) => (isDirty(flags[field]) || kept.has(field)) && (isOriginal || input[field].trim() !== ''),
      );
      if (changed.length === 0) return values;
      const texts = textsOf(changed, (field) => (translations[field] === '' ? null : translations[field]));
      return { ...values, translations: { [other]: texts } };
    },
  };
}

export type ContentTranslations<F extends string> = ReturnType<typeof useContentTranslations<F>>;
