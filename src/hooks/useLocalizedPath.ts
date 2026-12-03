import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { localizedPagePath, localizedPath, type PublicPage } from '@config/site';
import { currentLanguage } from '@lib/i18n';

export function useLocalizedPath(): (path: string) => string {
  useTranslation();
  const language = currentLanguage();
  return useCallback((path: string) => localizedPath(path, language), [language]);
}

export function useLocalizedPage(): (page: PublicPage) => string {
  useTranslation();
  const language = currentLanguage();
  return useCallback((page: PublicPage) => localizedPagePath(page, language), [language]);
}
