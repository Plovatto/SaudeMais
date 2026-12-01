import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuCalendar, LuMinus, LuPlus } from 'react-icons/lu';
import type { z } from 'zod';
import { FormShell } from '@components/forms/FormShell';
import { AnimatedNumber, FieldError, IconButton, Input, Reveal, Switch, Textarea } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { addDays, formatCivilDate, isCivilDate, middayOf } from '@lib/date';
import type { FieldAliases } from '@lib/form-errors';
import {
  certificateLimits,
  certificateSchema,
  LIMITS,
  toCertificateBody,
  type CertificateValues,
} from './documents-schemas';
import { documentMessages, type IssueFormProps } from './issue-form';

const ALIASES: FieldAliases<CertificateValues> = {
  'content.startDate': 'startDate',
  'content.days': 'days',
  'content.cid': 'cid',
  'content.note': 'note',
};

const FIELDS = ['startDate', 'days', 'cid', 'note'] as const;

export function CertificateForm({
  appointmentDay,
  submitting,
  onSubmit,
  onCancel,
}: IssueFormProps & { appointmentDay: string }) {
  const { t } = useTranslation('documents');
  const daysId = useId();
  const cidHintId = useId();
  const schema = useMemo(() => certificateSchema(appointmentDay), [appointmentDay]);
  const { register, control, handleSubmit, setError, getErrors, trigger, formState } = useForm<
    CertificateValues,
    unknown,
    z.output<typeof schema>
  >({
    resolver: zodResolver(schema),
    defaultValues: { startDate: appointmentDay, days: 1, includeCid: false, cid: '', note: '' },
  });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    FIELDS,
    undefined,
    documentMessages(),
    ALIASES,
  );
  const submit = handleSubmit((values) => run(() => onSubmit(toCertificateBody(values))));
  const [startDate, days, includeCid] = useWatch({ control, name: ['startDate', 'days', 'includeCid'] });
  const errors = formState.errors;
  const lastDay = isCivilDate(startDate) ? addDays(startDate, days - 1) : null;

  return (
    <FormShell
      onSubmit={submit}
      alert={alert}
      submitting={submitting || formState.isSubmitting}
      onCancel={onCancel}
      submitLabel={t('certificate.submit')}
    >
      <Input
        label={t('certificate.startDate')}
        type="date"
        icon={<LuCalendar />}
        {...certificateLimits(appointmentDay)}
        error={errors.startDate?.message}
        {...register('startDate')}
      />
      <Controller
        control={control}
        name="days"
        render={({ field }) => (
          <div role="group" aria-labelledby={daysId} className="flex flex-col gap-1.5">
            <p id={daysId} className="text-text text-sm font-medium">
              {t('certificate.days')}
            </p>
            <div className="rounded-field border-border-strong bg-surface flex items-center justify-between gap-2 border p-1">
              <IconButton
                label={t('certificate.fewer')}
                icon={<LuMinus />}
                disabled={field.value <= LIMITS.days.min}
                onClick={() => field.onChange(Math.max(LIMITS.days.min, field.value - 1))}
              />
              <output aria-live="polite" className="text-text text-lg font-semibold tabular-nums">
                <AnimatedNumber value={field.value} />
              </output>
              <IconButton
                label={t('certificate.more')}
                icon={<LuPlus />}
                disabled={field.value >= LIMITS.days.max}
                onClick={() => field.onChange(Math.min(LIMITS.days.max, field.value + 1))}
              />
            </div>
            <p className="text-text-muted text-xs tabular-nums">
              {lastDay && t('certificate.until', { count: days, date: formatCivilDate(middayOf(lastDay)) })}
            </p>
            <FieldError>{errors.days?.message}</FieldError>
          </div>
        )}
      />
      <Controller
        control={control}
        name="includeCid"
        render={({ field }) => (
          <div className="flex flex-col gap-1.5">
            <Switch
              checked={field.value}
              onCheckedChange={field.onChange}
              label={t('certificate.includeCid')}
              ariaDescribedBy={cidHintId}
            />
            <p id={cidHintId} className="text-text-muted text-xs">
              {t('certificate.cidHint')}
            </p>
          </div>
        )}
      />
      <Reveal value={includeCid || null} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <Input
            label={t('certificate.cid')}
            placeholder={t('certificate.cidPlaceholder')}
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={8}
            className="[&_input:not(:placeholder-shown)]:uppercase"
            error={errors.cid?.message}
            {...register('cid')}
          />
        )}
      </Reveal>
      <Textarea
        label={t('certificate.note')}
        placeholder={t('certificate.notePlaceholder')}
        rows={3}
        maxLength={LIMITS.certificateNote}
        error={errors.note?.message}
        {...register('note')}
      />
      <p className="text-text-muted text-xs">{t('section.asWritten')}</p>
    </FormShell>
  );
}
