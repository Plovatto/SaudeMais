import { useCallback, useEffect, useRef, useState } from 'react';
import {
  get,
  type FieldError,
  type FieldErrors,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { FlatNamespace, ParseKeysWithoutVariables } from 'i18next';
import { apiAlertMessage, setApiFieldErrors, type FieldAliases } from '@lib/form-errors';
import { i18n, onLanguageChange } from '@lib/i18n';
import type { MessageOverrides } from '@lib/messages/errors';

export type SubmitForm<T extends FieldValues> = Pick<UseFormReturn<T>, 'getErrors' | 'setError' | 'trigger'>;

export type LocalErrorKey = Extract<ParseKeysWithoutVariables<FlatNamespace[]>, `${FlatNamespace}:${string}`>;

export type SetLocalError<T extends FieldValues> = (
  name: Path<T>,
  key: LocalErrorKey,
  options?: { shouldFocus: boolean },
) => void;

const localErrorNames = <T extends FieldValues>(errors: FieldErrors<T>) =>
  (Object.keys(errors) as Path<T>[]).filter((name) => {
    const error = errors[name];
    return (
      name !== 'root' && error !== undefined && (error.type !== undefined || error.message === undefined)
    );
  });

export function useFormSubmit<T extends FieldValues>(
  { getErrors, setError, trigger }: SubmitForm<T>,
  fields: readonly Path<T>[],
  onError?: (error: unknown, setLocalError: SetLocalError<T>) => boolean,
  messages?: MessageOverrides,
  aliases?: FieldAliases<T>,
) {
  useTranslation();
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const localErrors = useRef(new Map<Path<T>, { key: LocalErrorKey; message: string }>());
  const setLocalError = useCallback<SetLocalError<T>>(
    (name, key, options) => {
      const message = i18n.t(key);
      localErrors.current.set(name, { key, message });
      setError(name, { message }, options);
    },
    [setError],
  );
  useEffect(
    () =>
      onLanguageChange(() => {
        const errors = getErrors();
        const names = localErrorNames(errors);
        if (names.length > 0) void trigger(names);
        localErrors.current.forEach(({ key, message }, name) => {
          const shown = get<FieldErrors<T>, FieldError | undefined>(errors, name);
          if (shown?.message === message) setLocalError(name, key);
          else localErrors.current.delete(name);
        });
      }),
    [getErrors, trigger, setLocalError],
  );
  const run = async (action: () => Promise<void>) => {
    setFailure(null);
    try {
      await action();
    } catch (error) {
      if (onError?.(error, setLocalError)) return;
      setApiFieldErrors(error, setError, fields, aliases);
      setFailure({ error });
    }
  };
  const alert = failure && apiAlertMessage(failure.error, fields, messages, aliases);
  return { alert, run, setLocalError };
}
