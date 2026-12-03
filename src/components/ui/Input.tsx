import type { ComponentProps, ReactNode } from 'react';
import { FieldControl } from './FieldControl';
import { splitFieldProps, type FieldProps } from './field-props';
import { controlInput } from './styles';
import { isTemporal } from './temporal';
import { TemporalInput } from './TemporalInput';

export interface InputProps extends Omit<ComponentProps<'input'>, 'aria-describedby'>, FieldProps {
  icon?: ReactNode;
  end?: ReactNode;
  boxClassName?: string | undefined;
}

export function Input({ icon, end, boxClassName, ...props }: InputProps) {
  if (isTemporal(props.type)) return <TemporalInput {...props} type={props.type} icon={icon} end={end} />;
  const [field, inputProps] = splitFieldProps(props);
  return (
    <FieldControl {...field} icon={icon} end={end} boxClassName={boxClassName}>
      {(control) => <input className={controlInput} {...inputProps} {...control} />}
    </FieldControl>
  );
}
