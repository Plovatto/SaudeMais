import type { ReactNode, Ref } from 'react';
import { cx } from '@lib/cx';

export const stepStack = 'flex flex-col gap-7';

export interface StepSectionProps {
  title: string;
  hint?: string | undefined;
  aside?: ReactNode;
  className?: string | undefined;
  ref?: Ref<HTMLFieldSetElement>;
  children: ReactNode;
}

export function StepSection({ title, hint, aside, className, ref, children }: StepSectionProps) {
  return (
    <fieldset ref={ref} data-cascade className={cx('flex min-w-0 flex-col gap-4', className)}>
      <legend className="mb-3 flex w-full items-baseline justify-between gap-3">
        <span className="flex flex-col gap-0.5">
          <span className="text-text text-[0.9375rem] font-semibold">{title}</span>
          {hint && <span className="text-text-secondary text-[0.8125rem]">{hint}</span>}
        </span>
        {aside}
      </legend>
      {children}
    </fieldset>
  );
}
