export const LANGUAGES = ['pt', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'pt';

export const HTML_LANG: Record<Language, string> = { pt: 'pt-BR', en: 'en' };

export const INTL_LOCALE: Record<Language, string> = { pt: 'pt-BR', en: 'en-US' };

export const LANGUAGE_NAMES: Record<Language, string> = { pt: 'Português', en: 'English' };

export function isLanguage(value: unknown): value is Language {
  return value === 'pt' || value === 'en';
}

export function resolvePreferredLanguage(stored: string | null, system: readonly string[]): Language {
  if (isLanguage(stored)) return stored;
  if (system.length === 0) return DEFAULT_LANGUAGE;
  const supported = system.map((tag) => tag.toLowerCase().split('-')[0]).find(isLanguage);
  return supported ?? 'en';
}
