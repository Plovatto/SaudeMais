import { addressLanguage } from '@config/site';
import { isCrawler } from './crawler';
import { isLanguage, resolvePreferredLanguage, type Language } from './language';

export const LANGUAGE_CHOICE_KEY = 'saudemais:v1:language-choice';

export function storedLanguageChoice(): Language | undefined {
  try {
    const stored = localStorage.getItem(LANGUAGE_CHOICE_KEY);
    return isLanguage(stored) ? stored : undefined;
  } catch {
    return undefined;
  }
}

export function storeLanguageChoice(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_CHOICE_KEY, language);
  } catch {
    return;
  }
}

export function systemLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages.length > 0 ? navigator.languages : [navigator.language];
}

export const systemLanguage = (): Language => resolvePreferredLanguage(null, systemLanguages());

export function detectLanguage(): Language {
  if (typeof location !== 'undefined' && isCrawler()) return addressLanguage(location.pathname);
  return storedLanguageChoice() ?? systemLanguage();
}
