import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormShell } from '@components/forms/FormShell';
import { Collapse, Input, Switch, useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { todayInSaoPaulo } from '@lib/date';
import { LIMITS, medicationSchema, medicationValues, type MedicationValues } from './clinical-schemas';
import type { Medication } from './clinical-types';

export interface MedicationFormProps {
  entry: Medication | null;
  onSave: (values: MedicationValues) => Promise<unknown>;
  onClose: () => void;
}

export function MedicationForm({ entry, onSave, onClose }: MedicationFormProps) {
  const { t } = useTranslation(['clinicalLists', 'common']);
  const { show } = useToast();
  const form = useForm<MedicationValues>({
    resolver: zodResolver(medicationSchema),
    defaultValues: medicationValues(entry),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const stopped = useWatch({ control: form.control, name: 'stopped' });
  const { alert, run } = useFormSubmit(form, ['name', 'dose', 'instructions', 'startedOn', 'stoppedOn']);
  const today = todayInSaoPaulo();

  const submit = handleSubmit((values) =>
    run(async () => {
      await onSave(values);
      onClose();
      show({ message: t(entry ? 'medications.updated' : 'medications.added'), tone: 'success' });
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
        label={t('form.name')}
        placeholder={t('form.namePlaceholder')}
        maxLength={LIMITS.name}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t('form.dose')}
          labelNote={t('common:status.optional')}
          placeholder={t('form.dosePlaceholder')}
          maxLength={LIMITS.dose}
          autoComplete="off"
          error={errors.dose?.message}
          {...register('dose')}
        />
        <Input
          type="date"
          label={t('form.startedOn')}
          labelNote={t('common:status.optional')}
          max={today}
          error={errors.startedOn?.message}
          {...register('startedOn')}
        />
      </div>
      <Input
        label={t('form.instructions')}
        labelNote={t('common:status.optional')}
        placeholder={t('form.instructionsPlaceholder')}
        maxLength={LIMITS.instructions}
        autoComplete="off"
        error={errors.instructions?.message}
        {...register('instructions')}
      />
      {entry && (
        <>
          <Controller
            control={form.control}
            name="stopped"
            render={({ field }) => (
              <Switch label={t('form.stopped')} checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          <Collapse open={stopped}>
            <Input
              type="date"
              label={t('form.stoppedOn')}
              hint={t('form.stoppedOnHint')}
              max={today}
              error={errors.stoppedOn?.message}
              {...register('stoppedOn')}
            />
          </Collapse>
        </>
      )}
    </FormShell>
  );
}
