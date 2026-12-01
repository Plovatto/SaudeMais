import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormDropdown } from '@components/forms/FormFields';
import { FormShell } from '@components/forms/FormShell';
import { Input, Textarea, useToast } from '@components/ui';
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
        placeholder={t('form.substancePlaceholder')}
        maxLength={LIMITS.substance}
        autoComplete="off"
        error={errors.substance?.message}
        {...register('substance')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormDropdown
          control={form.control}
          name="category"
          label={t('form.category')}
          placeholder={t('form.categoryPlaceholder')}
          options={ALLERGY_CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
        />
        <FormDropdown
          control={form.control}
          name="severity"
          label={t('form.severity')}
          placeholder={t('form.severityPlaceholder')}
          options={ALLERGY_SEVERITIES.map((value) => ({ value, label: t(`severities.${value}`) }))}
        />
      </div>
      <Textarea
        label={t('form.reaction')}
        labelNote={t('common:status.optional')}
        placeholder={t('form.reactionPlaceholder')}
        maxLength={LIMITS.reaction}
        rows={3}
        error={errors.reaction?.message}
        {...register('reaction')}
      />
    </FormShell>
  );
}
