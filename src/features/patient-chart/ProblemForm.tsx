import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { Problem } from '@components/clinical-lists/clinical-types';
import { FormShell } from '@components/forms/FormShell';
import { Collapse, Input, RadioChips, Switch, useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { todayInSaoPaulo } from '@lib/date';
import { IcdCombobox } from './IcdCombobox';
import { problemSchema, problemValues, VERIFICATIONS, type ProblemValues } from './problem-schemas';

export interface ProblemFormProps {
  entry: Problem | null;
  onSave: (values: ProblemValues) => Promise<unknown>;
  onClose: () => void;
}

export function ProblemForm({ entry, onSave, onClose }: ProblemFormProps) {
  const { t } = useTranslation(['clinicalLists', 'common']);
  const { show } = useToast();
  const form = useForm<ProblemValues>({
    resolver: zodResolver(problemSchema),
    defaultValues: problemValues(entry),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const resolved = useWatch({ control: form.control, name: 'resolved' });
  const { alert, run } = useFormSubmit(form, ['icd', 'verification', 'onsetOn', 'resolvedOn']);
  const today = todayInSaoPaulo();

  const submit = handleSubmit((values) =>
    run(async () => {
      await onSave(values);
      onClose();
      show({ message: t(entry ? 'problems.updated' : 'problems.added'), tone: 'success' });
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
      {entry ? (
        <div className="rounded-tile border-border bg-surface-muted flex items-center gap-3 border p-3">
          <span className="bg-role-soft text-role-text rounded-md px-2 py-1 text-xs font-semibold tabular-nums">
            {entry.icd.code}
          </span>
          <span className="text-text min-w-0 flex-1 text-sm break-words">{entry.icd.name}</span>
        </div>
      ) : (
        <Controller
          control={form.control}
          name="icd"
          render={({ field, fieldState }) => (
            <IcdCombobox
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
              inputRef={field.ref}
            />
          )}
        />
      )}
      <Controller
        control={form.control}
        name="verification"
        render={({ field }) => (
          <RadioChips
            legend={t('form.verification')}
            options={VERIFICATIONS.map((value) => ({ value, label: t(`verification.${value}`) }))}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
      <Input
        type="date"
        label={t('form.onsetOn')}
        labelNote={t('common:status.optional')}
        max={today}
        error={errors.onsetOn?.message}
        {...register('onsetOn')}
      />
      {entry && (
        <>
          <Controller
            control={form.control}
            name="resolved"
            render={({ field }) => (
              <Switch label={t('form.resolved')} checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          <Collapse open={resolved}>
            <Input
              type="date"
              label={t('form.resolvedOn')}
              hint={t('form.resolvedOnHint')}
              max={today}
              error={errors.resolvedOn?.message}
              {...register('resolvedOn')}
            />
          </Collapse>
        </>
      )}
    </FormShell>
  );
}
