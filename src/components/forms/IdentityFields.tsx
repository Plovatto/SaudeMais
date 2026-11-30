import type { FieldValues, Path, UseFormRegisterReturn, UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuCake, LuIdCard, LuLock, LuPersonStanding } from 'react-icons/lu';
import { FormDropdown } from '@components/forms/FormFields';
import { Input } from '@components/ui';
import { SEXES, sexHints, sexLabels } from '@constants/sexes';
import { caretAfterDigits, cpfDigits, formatCpf } from '@lib/cpf';
import { birthDateLimits } from '@lib/validation/account-fields';

type IdentityField = 'cpf' | 'sex' | 'birthDate';

export interface IdentityFieldsProps<T extends FieldValues> {
  form: Pick<UseFormReturn<T>, 'register' | 'control'>;
  names: Record<IdentityField, Path<T>>;
  errors: { cpf?: string | undefined; birthDate?: string | undefined };
  lockedCpf?: string | null;
}

export function IdentityFields<T extends FieldValues>({
  form,
  names,
  errors,
  lockedCpf = null,
}: IdentityFieldsProps<T>) {
  const { t } = useTranslation('identity');
  const cpf = form.register(names.cpf);
  return (
    <>
      {lockedCpf ? (
        <Input
          label={t('fields.cpf')}
          value={formatCpf(lockedCpf)}
          readOnly
          icon={<LuIdCard />}
          end={<LuLock aria-hidden className="text-text-muted me-3.5 shrink-0" />}
          hint={t('fields.cpfLockedHint')}
        />
      ) : (
        <CpfInput registration={cpf} label={t('fields.cpf')} hint={t('fields.cpfHint')} error={errors.cpf} />
      )}
      <FormDropdown
        control={form.control}
        name={names.sex}
        label={t('fields.sex')}
        placeholder={t('fields.sexPlaceholder')}
        hint={t('fields.sexHint')}
        icon={<LuPersonStanding />}
        options={SEXES.map((value) => ({ value, label: sexLabels[value], hint: sexHints[value] }))}
      />
      <Input
        label={t('fields.birthDate')}
        type="date"
        autoComplete="bday"
        icon={<LuCake />}
        hint={t('fields.birthDateHint')}
        {...birthDateLimits()}
        error={errors.birthDate}
        {...form.register(names.birthDate)}
      />
    </>
  );
}

export interface CpfInputProps {
  registration: UseFormRegisterReturn;
  label: string;
  hint: string;
  error: string | undefined;
}

export function CpfInput({ registration, label, hint, error }: CpfInputProps) {
  const { t } = useTranslation('identity');
  return (
    <Input
      label={label}
      inputMode="numeric"
      autoComplete="off"
      placeholder={t('fields.cpfPlaceholder')}
      hint={hint}
      icon={<LuIdCard />}
      error={error}
      {...registration}
      onChange={(event) => {
        const input = event.target;
        const typed = cpfDigits(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
        input.value = formatCpf(input.value);
        const caret = caretAfterDigits(input.value, typed);
        input.setSelectionRange(caret, caret);
        void registration.onChange(event);
      }}
    />
  );
}

export function MaskedCpfField({ cpf }: { cpf: string | null }) {
  const { t } = useTranslation('identity');
  return (
    <Input
      label={t('fields.cpf')}
      value={cpf ?? t('fields.notInformed')}
      readOnly
      icon={<LuIdCard />}
      end={<LuLock aria-hidden className="text-text-muted me-3.5 shrink-0" />}
      hint={t('fields.maskedHint')}
    />
  );
}
