import { useEffect, useState } from 'react';
import type { FieldErrors, FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { apiAlertMessage, setApiFieldErrors, type FieldAliases } from '@lib/form-errors';
import { onLanguageChange } from '@lib/i18n';
import type { MessageOverrides } from '@lib/messages/errors';

export type SubmitForm<T extends FieldValues> = Pick<UseFormReturn<T>, 'getErrors' | 'setError' | 'trigger'>;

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
  onError?: (error: unknown) => boolean,
  messages?: MessageOverrides,
  aliases?: FieldAliases<T>,
) {
  useTranslation();
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  useEffect(
    () =>
      onLanguageChange(() => {
        const names = localErrorNames(getErrors());
        if (names.length > 0) void trigger(names);
      }),
    [getErrors, trigger],
  );
  const run = async (action: () => Promise<void>) => {
    setFailure(null);
    try {
      await action();
    } catch (error) {
      if (onError?.(error)) return;
      setApiFieldErrors(error, setError, fields, aliases);
      setFailure({ error });
    }
  };
  const alert = failure && apiAlertMessage(failure.error, fields, messages, aliases);
  return { alert, run };
}
