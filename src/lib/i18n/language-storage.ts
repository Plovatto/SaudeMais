import { pathLanguage } from '@config/site';
import { resolvePreferredLanguage, type Language } from './language';

export const LANGUAGE_STORAGE_KEY = 'saudemais:v1:language';

export function readStoredLanguage(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function storeLanguage(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    return;
  }
}

export function systemLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages.length > 0 ? navigator.languages : [navigator.language];
}

export function detectLanguage(): Language {
  const fromPath = typeof location === 'undefined' ? undefined : pathLanguage(location.pathname);
  return fromPath ?? resolvePreferredLanguage(readStoredLanguage(), systemLanguages());
}
