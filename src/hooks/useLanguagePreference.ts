import { useCallback, useEffect, useRef } from 'react';
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { updateProfile } from '@lib/api/profile-api';
import { sessionQuery, type CurrentUser } from '@lib/auth/useSession';
import { chooseLanguage, isLanguage, storedLanguageChoice, systemLanguage, type Language } from '@lib/i18n';

const LOCALE_MUTATION = ['session', 'locale'] as const;

interface LocaleChoice {
  locale: Language;
  localeChosen: boolean;
}

const isLocaleChoice = (value: unknown): value is LocaleChoice =>
  typeof value === 'object' &&
  value !== null &&
  'locale' in value &&
  isLanguage(value.locale) &&
  'localeChosen' in value &&
  typeof value.localeChosen === 'boolean';

function lastRequestedChoice(queryClient: QueryClient): LocaleChoice | undefined {
  const pending = queryClient
    .getMutationCache()
    .findAll({ mutationKey: LOCALE_MUTATION, status: 'pending' })
    .at(-1)?.state.variables;
  if (isLocaleChoice(pending)) return pending;
  const user = queryClient.getQueryData(sessionQuery.queryKey);
  return user && isLanguage(user.locale)
    ? { locale: user.locale, localeChosen: user.localeChosen }
    : undefined;
}

function useSaveLocale() {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationKey: LOCALE_MUTATION,
    scope: { id: 'locale' },
    mutationFn: (choice: LocaleChoice) => updateProfile(choice),
    onSuccess: (user) => queryClient.setQueryData(sessionQuery.queryKey, user),
  });
  return mutate;
}

export function useSelectLanguage() {
  const queryClient = useQueryClient();
  const save = useSaveLocale();
  return useCallback(
    (language: Language) => {
      void chooseLanguage(language);
      if (!queryClient.getQueryData(sessionQuery.queryKey)) return;
      const last = lastRequestedChoice(queryClient);
      if (last?.locale !== language || !last.localeChosen) save({ locale: language, localeChosen: true });
    },
    [queryClient, save],
  );
}

export function useSyncLanguagePreference(user: CurrentUser | undefined) {
  const save = useSaveLocale();
  const synced = useRef<string>(undefined);
  const id = user?.id;
  const locale = user?.locale;
  const localeChosen = user?.localeChosen;
  useEffect(() => {
    if (id === undefined || locale === undefined || localeChosen === undefined || synced.current === id) {
      return;
    }
    synced.current = id;
    if (localeChosen && locale !== null) {
      void chooseLanguage(locale);
      return;
    }
    const choice = storedLanguageChoice();
    if (choice) {
      save({ locale: choice, localeChosen: true });
      return;
    }
    const system = systemLanguage();
    if (locale !== system) save({ locale: system, localeChosen: false });
  }, [id, locale, localeChosen, save]);
}
