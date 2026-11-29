import { useCallback, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionQuery, type CurrentUser } from '@lib/auth/useSession';
import { changeLanguage, currentLanguage, type Language } from '@lib/i18n';
import { updateProfile } from './profile-api';

function useSaveLocale() {
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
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
      const user = queryClient.getQueryData(sessionQuery.queryKey);
      if (user && user.locale !== language) save(language);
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
