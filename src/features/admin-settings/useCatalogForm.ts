import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from 'react-hook-form';
import type { z } from 'zod';
import { useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import type { FieldAliases } from '@lib/form-errors';
import type { MessageOverrides } from '@lib/messages/errors';
import { catalogMessages } from './catalog-messages';
import type { DirtyFlags } from './dirty-values';

export interface CatalogFormOptions<T extends FieldValues> {
  schema: z.ZodType<T, FieldValues>;
  defaultValues: DefaultValues<T> | undefined;
  fields: readonly Path<T>[];
  save: (values: T, dirty: DirtyFlags) => Promise<unknown>;
  invalidate: readonly QueryKey[];
  success: string;
  onDone?: () => void;
  messages?: MessageOverrides;
  aliases?: FieldAliases<T>;
  editing?: boolean;
  pendingChanges?: boolean;
}

export function useCatalogForm<T extends FieldValues>({
  schema,
  defaultValues,
  fields,
  save,
  invalidate,
  success,
  onDone,
  messages = catalogMessages,
  aliases,
  editing = false,
  pendingChanges = false,
}: CatalogFormOptions<T>) {
  const queryClient = useQueryClient();
  const { show } = useToast();
  const form = useForm<T>({
    resolver: zodResolver(schema) as Resolver<T>,
    ...(defaultValues && { defaultValues }),
  });
  const { alert, run } = useFormSubmit(form, fields, undefined, messages, aliases);
  const { dirtyFields, isDirty } = form.formState;
  const onSubmit = form.handleSubmit((values) =>
    run(async () => {
      await save(values, dirtyFields);
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      show({ message: success, tone: 'success' });
      onDone?.();
    }),
  );
  return { ...form, alert, onSubmit, unchanged: editing && !isDirty && !pendingChanges };
}
