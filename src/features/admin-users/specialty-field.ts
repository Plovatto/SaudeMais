import type { Ref } from 'react';
import type { FieldErrors } from 'react-hook-form';
import type { SpecialtyListFieldProps } from './SpecialtyListField';
import type { DoctorProfileValues } from './user-schemas';

type SpecialtyErrors = FieldErrors<DoctorProfileValues>['specialties'];

export const specialtyFieldProps = (
  {
    value,
    onChange,
    ref,
  }: Pick<SpecialtyListFieldProps, 'value' | 'onChange'> & { ref: Ref<HTMLButtonElement> },
  errors: SpecialtyErrors,
): Pick<SpecialtyListFieldProps, 'value' | 'onChange' | 'error' | 'rqeErrors' | 'focusRef'> => ({
  value,
  onChange,
  focusRef: ref,
  error: errors?.message ?? errors?.root?.message,
  rqeErrors: value.map((_, index) => errors?.[index]?.rqe?.message),
});
