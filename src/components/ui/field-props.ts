import type { ReactNode } from 'react';

export interface FieldProps {
  label: string;
  labelHidden?: boolean | undefined;
  labelNote?: string | undefined;
  hint?: string | undefined;
  hintAction?: ReactNode;
  error?: string | undefined;
  invalid?: boolean | undefined;
  'aria-describedby'?: string | undefined;
}

interface FieldOwnProps extends FieldProps {
  id?: string | undefined;
  className?: string | undefined;
}

export function splitFieldProps<T extends FieldOwnProps>(props: T) {
  const {
    id,
    label,
    labelHidden,
    labelNote,
    hint,
    hintAction,
    error,
    invalid,
    'aria-describedby': describedBy,
    className,
    ...rest
  } = props;
  const field: FieldOwnProps = {
    id,
    label,
    labelHidden,
    labelNote,
    hint,
    hintAction,
    error,
    invalid,
    'aria-describedby': describedBy,
    className,
  };
  return [field, rest] as const;
}
