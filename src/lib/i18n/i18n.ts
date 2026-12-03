import { createInstance, type BackendModule, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { z } from 'zod';
import { setLanguageProvider } from '@lib/api/api-fetch';
import { setIntlSource } from '@lib/intl';
import { languageNextTransition, withViewTransition } from '@lib/view-transition';
import { HTML_LANG, isLanguage, LANGUAGES, type Language } from './language';
import { detectLanguage, LANGUAGE_CHOICE_KEY, storeLanguageChoice } from './language-storage';

type Translations = { default: ResourceKey };

const loaders = import.meta.glob<Translations>('../../locales/*/*.json');

const fileOf = (language: string, namespace: string) => `../../locales/${language}/${namespace}.json`;

export const NAMESPACES = Object.keys(loaders)
  .map((path) => /\/locales\/pt\/([\w-]+)\.json$/.exec(path)?.[1])
  .filter((namespace) => namespace !== undefined);

const ROUTE_NAMESPACES: readonly string[] = ['landing'];

const INITIAL_NAMESPACES = NAMESPACES.filter((namespace) => !ROUTE_NAMESPACES.includes(namespace));

const backend: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read(language, namespace, callback) {
    const load = loaders[fileOf(language, namespace)];
    if (!load) {
      callback(new Error(`Missing translations ${language}/${namespace}`), false);
      return;
    }
    load().then(
      (module) => callback(null, module.default),
      (error: unknown) => callback(error instanceof Error ? error : new Error(String(error)), false),
    );
  },
};

export const i18n = createInstance();

export function currentLanguage(): Language {
  return isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : detectLanguage();
}

setLanguageProvider(currentLanguage);
setIntlSource({
  language: currentLanguage,
  t: (key, values) => i18n.t(key, { ...values, defaultValue: key }),
});
z.config({ customError: () => i18n.t('common:validation.invalid') });

function syncDocumentLanguage(language: Language): void {
  if (typeof document !== 'undefined') document.documentElement.lang = HTML_LANG[language];
}

let requested: Language | undefined;

export async function initI18n(language: Language = detectLanguage()): Promise<void> {
  requested = undefined;
  syncDocumentLanguage(language);
  if (i18n.isInitialized) {
    await i18n.changeLanguage(language);
    return;
  }
  await i18n
    .use(backend)
    .use(initReactI18next)
    .init({
      lng: language,
      fallbackLng: false,
      supportedLngs: LANGUAGES,
      ns: INITIAL_NAMESPACES,
      defaultNS: 'common',
      interpolation: { escapeValue: false },
      react: { useSuspense: false },
    });
}

export async function changeLanguage(language: Language): Promise<void> {
  if (language === (requested ?? currentLanguage())) return;
  requested = language;
  await i18n.loadLanguages(language);
  if (requested !== language) return;
  languageNextTransition();
  withViewTransition(() => {
    if (requested !== language) return;
    requested = undefined;
    void i18n.changeLanguage(language);
    syncDocumentLanguage(language);
  });
}

export async function chooseLanguage(language: Language): Promise<void> {
  storeLanguageChoice(language);
  await changeLanguage(language);
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== LANGUAGE_CHOICE_KEY || !i18n.isInitialized || !isLanguage(event.newValue)) return;
    void changeLanguage(event.newValue);
  });
}

export function onLanguageChange(listener: (language: Language) => void): () => void {
  const handler = (language: string) => {
    if (isLanguage(language)) listener(language);
  };
  i18n.on('languageChanged', handler);
  return () => i18n.off('languageChanged', handler);
}
