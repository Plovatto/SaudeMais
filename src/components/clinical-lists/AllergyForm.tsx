import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormShell } from '@components/forms/FormShell';
import { FieldError, Input, RadioChips, Textarea, useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import {
  ALLERGY_CATEGORIES,
  ALLERGY_SEVERITIES,
  allergySchema,
  allergyValues,
  LIMITS,
  type AllergyValues,
} from './clinical-schemas';
import type { Allergy } from './clinical-types';

export interface AllergyFormProps {
  entry: Allergy | null;
  onSave: (values: AllergyValues) => Promise<unknown>;
  onClose: () => void;
}

export function AllergyForm({ entry, onSave, onClose }: AllergyFormProps) {
  const { t } = useTranslation(['clinicalLists', 'common']);
  const { show } = useToast();
  const form = useForm<AllergyValues>({
    resolver: zodResolver(allergySchema),
    defaultValues: allergyValues(entry),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const { alert, run } = useFormSubmit(form, ['substance', 'category', 'severity', 'reaction']);

  const submit = handleSubmit((values) =>
    run(async () => {
      await onSave(values);
      onClose();
      show({ message: t(entry ? 'allergies.updated' : 'allergies.added'), tone: 'success' });
    }),
  );

  return (
    <FormShell
      onSubmit={submit}
      alert={alert}
      submitting={isSubmitting}
      onCancel={onClose}
      submitDisabled={entry !== null && !isDirty}
    >
      <Input
        label={t('form.substance')}
        hint={t('form.substanceHint')}
        maxLength={LIMITS.substance}
        autoComplete="off"
        error={errors.substance?.message}
        {...register('substance')}
      />
      <Controller
        control={form.control}
        name="category"
        render={({ field }) => (
          <RadioChips
            legend={t('form.category')}
            options={ALLERGY_CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
      <Controller
        control={form.control}
        name="severity"
        render={({ field, fieldState }) => (
          <div className="flex flex-col">
            <RadioChips
              legend={t('form.severity')}
              options={ALLERGY_SEVERITIES.map((value) => ({ value, label: t(`severities.${value}`) }))}
              value={field.value}
              onValueChange={field.onChange}
            />
            <FieldError>{fieldState.error?.message}</FieldError>
          </div>
        )}
      />
      <Textarea
        label={t('form.reaction')}
        labelNote={t('common:status.optional')}
        maxLength={LIMITS.reaction}
        rows={3}
        error={errors.reaction?.message}
        {...register('reaction')}
      />
    </FormShell>
  );
}
