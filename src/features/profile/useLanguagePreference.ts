import { useCallback, useEffect, useRef } from 'react';
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { sessionQuery, type CurrentUser } from '@lib/auth/useSession';
import { changeLanguage, currentLanguage, isLanguage, type Language } from '@lib/i18n';
import { updateProfile } from './profile-api';

const LOCALE_MUTATION = ['session', 'locale'] as const;

function lastRequestedLocale(queryClient: QueryClient) {
  const pending = queryClient
    .getMutationCache()
    .findAll({ mutationKey: LOCALE_MUTATION, status: 'pending' })
    .at(-1)?.state.variables;
  return isLanguage(pending) ? pending : queryClient.getQueryData(sessionQuery.queryKey)?.locale;
}

function useSaveLocale() {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationKey: LOCALE_MUTATION,
    scope: { id: 'locale' },
    mutationFn: (locale: Language) => updateProfile({ locale }),
    onSuccess: (user) => queryClient.setQueryData(sessionQuery.queryKey, user),
  });
  return mutate;
}

export function useSelectLanguage() {
  const queryClient = useQueryClient();
  const save = useSaveLocale();
  return useCallback(
    (language: Language) => {
      void changeLanguage(language);
      if (!queryClient.getQueryData(sessionQuery.queryKey)) return;
      if (lastRequestedLocale(queryClient) !== language) save(language);
    },
    [queryClient, save],
  );
}

export function useSyncLanguagePreference(user: CurrentUser | undefined) {
  const save = useSaveLocale();
  const synced = useRef<string>(undefined);
  const id = user?.id;
  const locale = user?.locale;
  useEffect(() => {
    if (id === undefined || locale === undefined || synced.current === id) return;
    synced.current = id;
    if (locale === null) save(currentLanguage());
    else void changeLanguage(locale);
  }, [id, locale, save]);
}
