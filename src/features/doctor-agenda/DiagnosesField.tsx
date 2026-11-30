import type { RefCallback } from 'react';
import { useController, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuX } from 'react-icons/lu';
import { AnimatedList, Checkbox, FieldError, IconButton, RadioChips } from '@components/ui';
import { overline } from '@components/ui/styles';
import { IcdCombobox } from '@features/patient-chart/IcdCombobox';
import { VERIFICATIONS } from '@features/patient-chart/problem-schemas';
import { MAX_DIAGNOSES, type DiagnosisValue } from './record-schema';

export interface DiagnosesFieldProps {
  value: DiagnosisValue[];
  onChange: (value: DiagnosisValue[]) => void;
  error?: string | undefined;
  inputRef?: RefCallback<HTMLInputElement> | undefined;
}

export function DiagnosesField({ value, onChange, error, inputRef }: DiagnosesFieldProps) {
  const { t } = useTranslation(['visitAssessment', 'clinicalLists']);
  const full = value.length >= MAX_DIAGNOSES;
  const update = (id: string, change: Partial<DiagnosisValue>) =>
    onChange(value.map((item) => (item.icd.id === id ? { ...item, ...change } : item)));
  return (
    <div className="flex flex-col gap-3">
      <AnimatedList
        as="ul"
        items={value}
        getKey={(item) => item.icd.id}
        appear={false}
        className="flex flex-col gap-2"
        aria-label={t('diagnoses.list')}
        renderItem={(item) => (
          <div className="rounded-tile border-border bg-surface-muted flex flex-col gap-2 border p-3">
            <div className="flex items-start gap-3">
              <span className="bg-role-soft text-role-text rounded-md px-2 py-1 text-xs font-semibold tabular-nums">
                {item.icd.code}
              </span>
              <span className="text-text min-w-0 flex-1 pt-0.5 text-sm break-words">{item.icd.name}</span>
              <IconButton
                label={t('diagnoses.remove', { code: item.icd.code })}
                icon={<LuX />}
                onClick={() => onChange(value.filter((other) => other.icd.id !== item.icd.id))}
              />
            </div>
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
          </div>
        )}
      />
      {full ? (
        <>
          <p className={overline}>{t('diagnoses.limit', { max: MAX_DIAGNOSES })}</p>
          <FieldError>{error}</FieldError>
        </>
      ) : (
        <IcdCombobox
          value={null}
          error={error}
          inputRef={inputRef}
          onChange={(code) => {
            if (code && !value.some((item) => item.icd.id === code.id))
              onChange([...value, { icd: code, verification: 'confirmed', addToProblems: true }]);
          }}
        />
      )}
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
