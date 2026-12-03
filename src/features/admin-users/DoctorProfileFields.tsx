import { useTranslation } from 'react-i18next';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { FormDropdown } from '@components/forms/FormFields';
import { StepSection, stepStack } from '@components/forms/StepSection';
import { FormAlert, Input, Reveal, Skeleton, Swap } from '@components/ui';
import { UFS } from '@constants/ufs';
import { errorMessage } from '@lib/messages/errors';
import { SpecialtyListField, type SpecialtyListFieldProps } from './SpecialtyListField';
import type { DoctorCatalog } from './useDoctorCatalog';
import type { DoctorProfileValues } from './user-schemas';

type DoctorField = Exclude<keyof DoctorProfileValues, 'specialties'>;

const UF_OPTIONS = UFS.map((uf) => ({ value: uf, label: uf }));

const toOptions = (items: readonly { id: string; name: string }[]) =>
  items.map((item) => ({ value: item.id, label: item.name }));

export interface DoctorProfileFieldsProps<T extends FieldValues> {
  catalog: DoctorCatalog;
  form: Pick<UseFormReturn<T>, 'register' | 'control'>;
  names: Record<DoctorField, Path<T>>;
  specialties: Pick<SpecialtyListFieldProps, 'value' | 'onChange' | 'error' | 'rqeErrors' | 'focusRef'>;
  registryNumberError: string | undefined;
  disabled?: boolean;
  autoFocus?: boolean;
  editing?: boolean;
}

export function DoctorProfileFields<T extends FieldValues>({
  catalog,
  form,
  names,
  specialties,
  registryNumberError,
  disabled = false,
  autoFocus = false,
  editing = false,
}: DoctorProfileFieldsProps<T>) {
  const { t } = useTranslation('adminUsers');
  const loading = catalog.loading && !catalog.error;
  const locked = disabled || catalog.error !== null;
  const unitOptions = toOptions(catalog.units);
  const council = catalog.councilOf(specialties.value[0]?.specialtyId ?? '');
  return (
    <Swap state={loading ? 'loading' : 'ready'}>
      {loading ? (
        <div aria-busy="true">
          <Skeleton className="h-72" />
        </div>
      ) : (
        <>
          <div className={stepStack}>
            <StepSection title={t('doctor.registration')}>
              <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
                <Input
                  label={
                    council
                      ? t('doctor.fields.councilNumber', { council })
                      : t('doctor.fields.registryNumber')
                  }
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={t('doctor.fields.registryPlaceholder')}
                  hint={council ? undefined : t('doctor.fields.registryHint')}
                  disabled={locked}
                  error={registryNumberError}
                  {...form.register(names.registryNumber)}
                />
                <FormDropdown
                  control={form.control}
                  name={names.registryUf}
                  label={t('doctor.fields.uf')}
                  placeholder={t('doctor.fields.ufPlaceholder')}
                  options={UF_OPTIONS}
                  disabled={locked}
                />
              </div>
              <FormDropdown
                control={form.control}
                name={names.unitId}
                label={t('doctor.fields.unit')}
                hint={editing ? t('doctor.fields.unitHintEdit') : undefined}
                placeholder={t('doctor.fields.unitPlaceholder')}
                options={unitOptions}
                disabled={locked}
              />
            </StepSection>
            <SpecialtyListField
              {...specialties}
              catalog={catalog}
              disabled={locked}
              autoFocus={autoFocus}
              editing={editing}
            />
          </div>
          <Reveal
            value={catalog.error && errorMessage(catalog.error)}
            className="[--reveal-gap:--spacing(4)]"
          >
            {(message) => <FormAlert>{message}</FormAlert>}
          </Reveal>
        </>
      )}
    </Swap>
  );
}
