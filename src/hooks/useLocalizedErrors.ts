import { useCallback, useEffect, useRef } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { onLanguageChange } from '@lib/i18n';

type LocalizedForm<T extends FieldValues> = Pick<UseFormReturn<T>, 'getFieldState' | 'setError'>;

type Shown = { text: string; message: () => string };

export function useLocalizedErrors<T extends FieldValues>({ getFieldState, setError }: LocalizedForm<T>) {
  const shown = useRef(new Map<Path<T>, Shown>());

  useEffect(
    () =>
      onLanguageChange(() => {
        shown.current.forEach(({ text, message }, name) => {
          if (getFieldState(name).error?.message !== text) {
            shown.current.delete(name);
            return;
          }
          const next = message();
          shown.current.set(name, { text: next, message });
          setError(name, { message: next });
        });
      }),
    [getFieldState, setError],
  );

  return useCallback(
    (name: Path<T>, message: () => string, options?: { shouldFocus: boolean }) => {
      const text = message();
      shown.current.set(name, { text, message });
      setError(name, { message: text }, options);
    },
    [setError],
  );
}
