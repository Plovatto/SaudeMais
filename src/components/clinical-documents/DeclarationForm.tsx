import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuClock } from 'react-icons/lu';
import type { z } from 'zod';
import { FormShell } from '@components/forms/FormShell';
import { Input, Textarea } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { formatLongDay } from '@lib/date';
import type { FieldAliases } from '@lib/form-errors';
import {
  declarationSchema,
  LIMITS,
  endTimeOf,
  timeOf,
  toDeclarationBody,
  type DeclarationValues,
} from './documents-schemas';
import { documentMessages, type IssueFormProps } from './issue-form';

const ALIASES: FieldAliases<DeclarationValues> = {
  'content.startsAt': 'start',
  'content.endsAt': 'end',
  'content.note': 'note',
};

const FIELDS = ['start', 'end', 'note'] as const;

export interface DeclarationFormProps extends IssueFormProps {
  appointmentDay: string;
  startsAt: string;
  endsAt: string;
}

export function DeclarationForm({
  appointmentDay,
  startsAt,
  endsAt,
  submitting,
  onSubmit,
  onCancel,
}: DeclarationFormProps) {
  const { t } = useTranslation('documents');
  const { register, handleSubmit, setError, getErrors, trigger, formState } = useForm<
    DeclarationValues,
    unknown,
    z.output<typeof declarationSchema>
  >({
    resolver: zodResolver(declarationSchema),
    defaultValues: { start: timeOf(startsAt), end: endTimeOf(endsAt), note: '' },
  });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    FIELDS,
    undefined,
    documentMessages(),
    ALIASES,
  );
  const submit = handleSubmit((values) => run(() => onSubmit(toDeclarationBody(appointmentDay, values))));
  const errors = formState.errors;

  return (
    <FormShell
      onSubmit={submit}
      alert={alert}
      submitting={submitting || formState.isSubmitting}
      onCancel={onCancel}
      submitLabel={t('declaration.submit')}
    >
      <p className="text-text-secondary text-[0.8125rem]">
        {t('declaration.intro', { date: formatLongDay(startsAt, { inline: true }) })}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label={t('declaration.start')}
          type="time"
          icon={<LuClock />}
          className="tabular-nums"
          error={errors.start?.message}
          {...register('start')}
        />
        <Input
          label={t('declaration.end')}
          type="time"
          icon={<LuClock />}
          className="tabular-nums"
          error={errors.end?.message}
          {...register('end')}
        />
      </div>
      <Textarea
        label={t('declaration.note')}
        placeholder={t('declaration.notePlaceholder')}
        rows={3}
        maxLength={LIMITS.declarationNote}
        error={errors.note?.message}
        {...register('note')}
      />
      <p className="text-text-muted text-xs">{t('section.asWritten')}</p>
    </FormShell>
  );
}
