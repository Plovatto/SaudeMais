import { useRef, type RefCallback } from 'react';
import { useController, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { AnimatedList, Checkbox, FieldError, IconButton, RadioChips } from '@components/ui';
import { VERIFICATIONS } from '@components/clinical-lists/clinical-schemas';
import { IcdCodeTile } from '@components/clinical-lists/IcdCodeTile';
import { IcdCombobox } from '@components/clinical-lists/IcdCombobox';
import type { IcdCode } from '@components/clinical-lists/clinical-types';
import { MAX_DIAGNOSES, type DiagnosisValue } from './record-schema';

export interface DiagnosesFieldProps {
  value: DiagnosisValue[];
  onChange: (value: DiagnosisValue[]) => void;
  error?: string | undefined;
  inputRef?: RefCallback<HTMLInputElement> | undefined;
}

export function DiagnosesField({ value, onChange, error, inputRef }: DiagnosesFieldProps) {
  const { t } = useTranslation(['visitAssessment', 'clinicalLists']);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const limitRef = useRef<HTMLParagraphElement>(null);
  const full = value.length >= MAX_DIAGNOSES;
  const update = (id: string, change: Partial<DiagnosisValue>) =>
    onChange(value.map((item) => (item.icd.id === id ? { ...item, ...change } : item)));
  const add = (code: IcdCode | null) => {
    if (!code || value.some((item) => item.icd.id === code.id)) return;
    const next = [...value, { icd: code, verification: 'confirmed' as const, addToProblems: true }];
    onChange(next);
    if (next.length >= MAX_DIAGNOSES) requestAnimationFrame(() => limitRef.current?.focus());
  };
  const remove = (id: string) => {
    onChange(value.filter((item) => item.icd.id !== id));
    requestAnimationFrame(() => searchRef.current?.focus());
  };
  return (
    <div className="flex flex-col gap-3">
      {full ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-text text-sm font-medium">{t('clinicalLists:form.icd')}</span>
          <p ref={limitRef} tabIndex={-1} className="text-text-muted text-xs focus-visible:outline-none">
            {t('diagnoses.limit', { max: MAX_DIAGNOSES })}
          </p>
          <FieldError>{error}</FieldError>
        </div>
      ) : (
        <IcdCombobox
          value={null}
          error={error}
          inputRef={(node) => {
            searchRef.current = node;
            inputRef?.(node);
          }}
          onChange={add}
        />
      )}
      <AnimatedList
        as="ul"
        items={value}
        getKey={(item) => item.icd.id}
        appear={false}
        className="flex flex-col gap-2 empty:hidden"
        aria-label={t('diagnoses.list')}
        renderItem={(item) => (
          <IcdCodeTile
            icd={item.icd}
            action={
              <IconButton
                label={t('diagnoses.remove', { code: item.icd.code })}
                icon={<LuX />}
                onClick={() => remove(item.icd.id)}
              />
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <RadioChips
                legend={t('clinicalLists:form.verification')}
                hideLegend
                variant="segment"
                options={VERIFICATIONS.map((option) => ({
                  value: option,
                  label: t(`clinicalLists:verification.${option}`),
                }))}
                value={item.verification}
                onValueChange={(verification) => update(item.icd.id, { verification })}
              />
              {item.addToProblems !== null && (
                <Checkbox
                  label={t('diagnoses.addToProblems')}
                  checked={item.addToProblems}
                  onChange={(event) => update(item.icd.id, { addToProblems: event.target.checked })}
                />
              )}
            </div>
          </IcdCodeTile>
        )}
      />
    </div>
  );
}

export interface DiagnosesControlProps<T extends FieldValues, O> {
  control: Control<T, unknown, O>;
  name: FieldPathByValue<T, DiagnosisValue[]>;
}

export function DiagnosesControl<T extends FieldValues, O>({ control, name }: DiagnosesControlProps<T, O>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <DiagnosesField
      value={field.value}
      onChange={field.onChange}
      error={fieldState.error?.message}
      inputRef={field.ref}
    />
  );
}
