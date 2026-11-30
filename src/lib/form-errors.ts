import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@lib/api/api-error';
import { errorMessage, messageFor, type MessageOverrides } from '@lib/messages/errors';

export type FieldAliases<T extends FieldValues> = Readonly<Record<string, Path<T>>>;

const fieldTargets = <T extends FieldValues>(
  error: ApiError,
  fields: readonly Path<T>[],
  aliases: FieldAliases<T>,
) =>
  [...fields.map((field) => [field, field] as const), ...Object.entries(aliases)].filter(
    ([name]) => error.fields[name],
  );

export function apiAlertMessage<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  messages?: MessageOverrides,
  aliases: FieldAliases<T> = {},
): string | null {
  if (!(error instanceof ApiError)) return errorMessage(error, messages);
  if (fieldTargets(error, fields, aliases).length > 0) return null;
  const fieldMessage = Object.values(error.fields).find(Boolean);
  const generic = error.code === 'VALIDATION_ERROR' || messageFor(error.code, messages) === undefined;
  return fieldMessage && generic ? fieldMessage : errorMessage(error, messages);
}

export function setApiFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  aliases: FieldAliases<T> = {},
): void {
  if (!(error instanceof ApiError)) return;
  fieldTargets(error, fields, aliases).forEach(([name, field], index) => {
    setError(field, { message: error.fields[name] ?? '' }, { shouldFocus: index === 0 });
  });
}

export function hasIncompleteDate(form: HTMLFormElement, name: string): boolean {
  const field = form.elements.namedItem(name);
  return field instanceof HTMLInputElement && field.validity.badInput;
}
