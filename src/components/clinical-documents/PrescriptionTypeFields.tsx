import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuCopy, LuHourglass, LuSignature } from 'react-icons/lu';
import type { z } from 'zod';
import { FieldError, Input, RadioChips, Reveal, Swap } from '@components/ui';
import {
  LIMITS,
  PATIENT_SEXES,
  PRESCRIPTION_TYPES,
  PRESCRIPTION_VALIDITY_DAYS,
  type prescriptionSchema,
  type PrescriptionType,
  type PrescriptionValues,
} from './documents-schemas';

interface PrescriptionTypeFieldsProps {
  form: UseFormReturn<PrescriptionValues, unknown, z.output<typeof prescriptionSchema>>;
}

function TypeSummary({ type }: { type: PrescriptionType }) {
  const { t } = useTranslation('documents');
  const days = PRESCRIPTION_VALIDITY_DAYS[type];
  if (days === null)
    return <p className="text-text-secondary text-[0.8125rem]">{t('prescriptionType.simpleHint')}</p>;
  return (
    <ul className="text-text-secondary flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
      <li className="flex items-center gap-1.5">
        <LuCopy aria-hidden className="text-text-muted shrink-0" />
        {t('prescriptionType.copies')}
      </li>
      <li className="flex items-center gap-1.5 tabular-nums">
        <LuHourglass aria-hidden className="text-text-muted shrink-0" />
        {t('prescriptionType.validity', { count: days })}
      </li>
      {type === 'special_control' && (
        <li className="flex basis-full items-center gap-1.5">
          <LuSignature aria-hidden className="text-text-muted shrink-0" />
          {t('prescriptionType.signatureFirst')}
        </li>
      )}
    </ul>
  );
}

export function PrescriptionTypeFields({ form }: PrescriptionTypeFieldsProps) {
  const { t } = useTranslation('documents');
  const { control, register, formState } = form;
  const type = useWatch({ control, name: 'type' });
  const errors = formState.errors;

  return (
    <div className="flex flex-col gap-3">
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <RadioChips
            variant="segment"
            legend={t('prescriptionType.legend')}
            options={PRESCRIPTION_TYPES.map((value) => ({
              value,
              label: t(`prescriptionType.options.${value}`),
            }))}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
      <div aria-live="polite">
        <Swap state={type}>
          <TypeSummary type={type} />
        </Swap>
      </div>
      <Reveal value={type === 'simple' ? null : type} className="[--reveal-gap:--spacing(1)]">
        {(shown) =>
          shown === 'antimicrobial' ? (
            <div className="rounded-tile border-border bg-surface-muted flex flex-col gap-3 border p-3.5">
              <Input
                label={t('prescriptionType.patientAge')}
                placeholder={t('prescriptionType.patientAgePlaceholder')}
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                className="tabular-nums"
                error={errors.patientAge?.message}
                {...register('patientAge')}
              />
              <div className="flex flex-col gap-1">
                <Controller
                  control={control}
                  name="patientSex"
                  render={({ field }) => (
                    <RadioChips
                      legend={t('prescriptionType.patientSex')}
                      options={PATIENT_SEXES.map((value) => ({
                        value,
                        label: t(`prescriptionType.sexes.${value}`),
                      }))}
                      value={field.value || undefined}
                      onValueChange={field.onChange}
                    />
                  )}
                />
                <FieldError>{errors.patientSex?.message}</FieldError>
              </div>
            </div>
          ) : (
            <div className="rounded-tile border-border bg-surface-muted border p-3.5">
              <Input
                label={t('prescriptionType.patientAddress')}
                placeholder={t('prescriptionType.patientAddressPlaceholder')}
                hint={t('prescriptionType.patientAddressHint')}
                autoComplete="off"
                maxLength={LIMITS.patientAddress.max}
                error={errors.patientAddress?.message}
                {...register('patientAddress')}
              />
            </div>
          )
        }
      </Reveal>
    </div>
  );
}
