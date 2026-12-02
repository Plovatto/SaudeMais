import { DEFAULT_LANGUAGE, INTL_LOCALE, type Language } from './i18n/language';

export type IntlTextKey =
  | 'date.unavailable'
  | 'date.when'
  | 'units.minute'
  | 'units.minutes'
  | 'units.day'
  | 'units.days'
  | 'units.hours'
  | 'units.points';

export type IntlTextValues = Record<string, string>;

export interface IntlSource {
  language: () => Language;
  t: (key: IntlTextKey, values?: IntlTextValues) => string;
}

let source: IntlSource = { language: () => DEFAULT_LANGUAGE, t: (key) => key };

export function setIntlSource(next: IntlSource): void {
  source = next;
}

export const intlText = (key: IntlTextKey, values?: IntlTextValues) => source.t(key, values);

export const intlLocale = () => INTL_LOCALE[source.language()];

function localized<Options, Format>(create: (locale: string, options: Options) => Format) {
  return (options: Options) => {
    const byLocale = new Map<string, Format>();
    return () => {
      const locale = intlLocale();
      const cached = byLocale.get(locale);
      if (cached) return cached;
      const format = create(locale, options);
      byLocale.set(locale, format);
      return format;
    };
  };
}

export const dateTimeFormat = localized(
  (locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options),
);

export const relativeTimeFormat = localized(
  (locale, options: Intl.RelativeTimeFormatOptions) => new Intl.RelativeTimeFormat(locale, options),
);

export const numberFormat = localized(
  (locale, options: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options),
);

export const listFormat = localized(
  (locale, options: Intl.ListFormatOptions) => new Intl.ListFormat(locale, options),
);

const conjunction = listFormat({ style: 'long', type: 'conjunction' });

export const formatList = (items: Iterable<string>) => conjunction().format(items);
