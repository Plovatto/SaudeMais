import { zodResolver } from '@hookform/resolvers/zod';
import { useLayoutEffect, useRef } from 'react';
import { useFieldArray, useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { LuPlus, LuX } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { AnimatedList, Button, FieldError, IconButton, Input, Textarea } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import type { FieldAliases } from '@lib/form-errors';
import { documentMessages, type IssueFormProps } from './issue-form';
import { PrescriptionTypeFields } from './PrescriptionTypeFields';
import {
  emptyItem,
  LIMITS,
  prescriptionSchema,
  toPrescriptionBody,
  type PrescriptionValues,
} from './documents-schemas';

type Item = PrescriptionValues['items'][number];

const ITEM_FIELDS = ['medication', 'dosage', 'quantity', 'days', 'instructions'] as const;

const TYPE_FIELDS = ['patientAge', 'patientSex', 'patientAddress'] as const;

const ALIASES: FieldAliases<PrescriptionValues> = Object.fromEntries([
  ...Array.from({ length: LIMITS.items.max }, (_, index) =>
    ITEM_FIELDS.map((field) => [`content.items.${index}.${field}`, `items.${index}.${field}`] as const),
  ).flat(),
  ...TYPE_FIELDS.map((field) => [`content.${field}`, field] as const),
]);

interface ItemFieldsProps {
  form: UseFormReturn<PrescriptionValues, unknown, z.output<typeof prescriptionSchema>>;
  index: number;
  removable: boolean;
  snapshot: Item | undefined;
  onRemove: () => void;
}

function ItemFields({ form, index, removable, snapshot, onRemove }: ItemFieldsProps) {
  const { t } = useTranslation('documents');
  const errors = snapshot ? undefined : form.formState.errors.items?.[index];
  const number = index + 1;
  const field = (name: (typeof ITEM_FIELDS)[number]) =>
    snapshot
      ? { value: snapshot[name], readOnly: true, disabled: true }
      : form.register(`items.${index}.${name}`);

  return (
    <fieldset className="rounded-tile border-border bg-surface-muted relative flex min-w-0 flex-col gap-3 border p-3.5">
      <legend className="text-text float-left min-h-8 pe-10 text-[0.8125rem]/8 font-semibold">
        {t('prescription.item', { number })}
      </legend>
      {removable && (
        <IconButton
          label={t('prescription.remove', { number })}
          icon={<LuX />}
          className="absolute end-1.5 top-1.5"
          data-remove-item
          onClick={onRemove}
        />
      )}
      <Input
        label={t('prescription.medication')}
        placeholder={t('prescription.medicationPlaceholder')}
        autoComplete="off"
        maxLength={LIMITS.medication}
        error={errors?.medication?.message}
        {...field('medication')}
      />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Input
          label={t('prescription.dosage')}
          placeholder={t('prescription.dosagePlaceholder')}
          autoComplete="off"
          maxLength={LIMITS.dosage}
          error={errors?.dosage?.message}
          {...field('dosage')}
        />
        <Input
          label={t('prescription.quantity')}
          placeholder={t('prescription.quantityPlaceholder')}
          autoComplete="off"
          maxLength={LIMITS.quantity}
          error={errors?.quantity?.message}
          {...field('quantity')}
        />
        <Input
          label={t('prescription.days')}
          placeholder={t('prescription.daysPlaceholder')}
          autoComplete="off"
          inputMode="numeric"
          maxLength={3}
          error={errors?.days?.message}
          {...field('days')}
        />
      </div>
      <Textarea
        label={t('prescription.instructions')}
        placeholder={t('prescription.instructionsPlaceholder')}
        rows={2}
        maxLength={LIMITS.instructions}
        error={errors?.instructions?.message}
        {...field('instructions')}
      />
    </fieldset>
  );
}

export function PrescriptionForm({ submitting, onSubmit, onCancel }: IssueFormProps) {
  const { t } = useTranslation('documents');
  const form = useForm<PrescriptionValues, unknown, z.output<typeof prescriptionSchema>>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: { type: 'simple', patientAge: '', patientSex: '', patientAddress: '', items: [emptyItem] },
  });
  const { control, handleSubmit, setError, getErrors, trigger, setFocus, formState } = form;
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const items = useWatch({ control, name: 'items' });
  const seen = useRef(new Map<string, Item>());
  const listRef = useRef<HTMLDivElement>(null);
  const removed = useRef<number | null>(null);
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    ['items', ...TYPE_FIELDS],
    undefined,
    documentMessages(),
    ALIASES,
  );
  const submit = handleSubmit((values) => run(() => onSubmit(toPrescriptionBody(values))));
  const full = fields.length >= LIMITS.items.max;
  const rows = fields.map((item, index) => ({ id: item.id, index }));

  useLayoutEffect(() => {
    fields.forEach((item, index) => {
      const value = items[index];
      if (value) seen.current.set(item.id, value);
    });
  }, [fields, items]);

  useLayoutEffect(() => {
    const index = removed.current;
    if (index === null) return;
    removed.current = null;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>(
      'li:not([inert]) [data-remove-item]',
    );
    const target = buttons?.[Math.min(index, buttons.length - 1)];
    if (target) target.focus();
    else setFocus('items.0.medication');
  }, [fields, setFocus]);

  return (
    <FormShell
      onSubmit={submit}
      alert={alert}
      submitting={submitting || formState.isSubmitting}
      onCancel={onCancel}
      submitLabel={t('prescription.submit')}
    >
      <PrescriptionTypeFields form={form} />
      <p className="text-text-secondary text-[0.8125rem]">{t('prescription.intro')}</p>
      <div ref={listRef}>
        <AnimatedList
          aria-label={t('kinds.prescription')}
          className="flex flex-col gap-3"
          appear={false}
          items={rows}
          getKey={(row) => row.id}
          renderItem={(row, state) => (
            <ItemFields
              form={form}
              index={row.index}
              removable={fields.length > 1}
              snapshot={state === 'leaving' ? seen.current.get(row.id) : undefined}
              onRemove={() => {
                removed.current = row.index;
                remove(row.index);
              }}
            />
          )}
        />
      </div>
      <FieldError>{formState.errors.items?.root?.message ?? formState.errors.items?.message}</FieldError>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          variant="ghost"
          size="sm"
          icon={<LuPlus />}
          disabled={full}
          onClick={() => append(emptyItem, { focusName: `items.${fields.length}.medication` })}
        >
          {t('prescription.add')}
        </Button>
        <p className="text-text-muted text-[0.78125rem] tabular-nums" aria-live="polite">
          {t('prescription.count', { count: fields.length, max: LIMITS.items.max })}
        </p>
      </div>
      <p className="text-text-muted text-xs">{t('section.asWritten')}</p>
    </FormShell>
  );
}
