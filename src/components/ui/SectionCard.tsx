import { useId, type ComponentProps, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { headerBar } from './styles';

export interface SectionCardProps extends Omit<ComponentProps<'section'>, 'title'> {
  title: string;
  description?: string | undefined;
  optional?: boolean;
  action?: ReactNode;
  flush?: boolean;
  raised?: boolean;
}

export function SectionCard({
  title,
  description,
  optional = false,
  action,
  flush = false,
  raised = false,
  className,
  children,
  ...props
}: SectionCardProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const hasAction = Boolean(action);
  return (
    <section
      aria-labelledby={titleId}
      className={cx(
        'rounded-card border-border bg-surface flex min-w-0 flex-col border',
        raised ? 'shadow-raised' : 'shadow-card',
        className,
      )}
      {...props}
    >
      <header
        className={cx(
          headerBar,
          'grid grid-cols-[minmax(0,1fr)_auto] gap-y-0.5 py-3.5',
          description && 'sm:grid-rows-[auto_auto]',
        )}
      >
        <h2
          id={titleId}
          className="text-text self-center text-[0.9375rem]/[1.35] font-semibold tracking-[-0.01em]"
        >
          {title}
          {optional && (
            <>
              {' '}
              <span className="text-text-muted text-[0.8125rem] font-normal">{t('status.optionalNote')}</span>
            </>
          )}
        </h2>
        {hasAction && (
          <div className="col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-x-2 sm:row-span-2">
            {action}
          </div>
        )}
        {description && (
          <p
            className={cx(
              'text-text-muted col-span-2 col-start-1 text-[0.8125rem]',
              hasAction && 'sm:col-span-1',
            )}
          >
            {description}
          </p>
        )}
      </header>
      <div
        className={
          flush ? 'border-border flex-1 border-t' : 'flex flex-1 flex-col gap-4 px-4 pt-1 pb-5 lg:px-5'
        }
      >
        {children}
      </div>
    </section>
  );
}
