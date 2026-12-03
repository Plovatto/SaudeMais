import { useId, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { headerBar } from './styles';

export interface SectionCardProps extends Omit<ComponentProps<'section'>, 'title'> {
  title: string;
  description?: string | undefined;
  optional?: boolean;
  action?: ReactNode;
  stackActions?: boolean;
  flush?: boolean;
  raised?: boolean;
  bare?: boolean;
  floor?: number | undefined;
}

export function SectionCard({
  title,
  description,
  optional = false,
  action,
  stackActions = false,
  flush = false,
  raised = false,
  bare = false,
  floor,
  className,
  children,
  ...props
}: SectionCardProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const hasAction = Boolean(action);
  return (
    <section
      data-cascade="frame"
      aria-labelledby={titleId}
      className={cx(
        'flex min-w-0 flex-col',
        !bare && 'rounded-card border-border bg-surface border',
        !bare && (raised ? 'shadow-raised' : 'shadow-card'),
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
          className={cx(
            'text-text self-center text-[0.9375rem]/[1.35] font-semibold tracking-[-0.01em]',
            stackActions && 'max-sm:col-span-2',
            bare && 'sr-only',
          )}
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
          <div
            className={cx(
              'col-start-2 row-start-1 flex shrink-0 items-center justify-end gap-x-2',
              description && 'sm:row-span-2',
              stackActions &&
                'max-sm:order-last max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-auto max-sm:mt-2.5 max-sm:*:first:flex-1',
            )}
          >
            {action}
          </div>
        )}
        {description && (
          <p
            className={cx(
              'text-text-muted col-span-2 col-start-1 text-[0.8125rem]',
              hasAction && (bare ? 'col-span-1 row-start-1 self-center' : 'sm:col-span-1'),
            )}
          >
            {description}
          </p>
        )}
      </header>
      <div
        data-cascade
        className={cx(
          flush ? 'border-border flex-1 border-t' : 'flex flex-1 flex-col gap-4 px-4 pt-1 pb-5 lg:px-5',
          floor !== undefined && 'flex flex-col @min-[880px]/columns:min-h-(--floor)',
        )}
        style={floor === undefined ? undefined : ({ '--floor': `${floor}px` } as CSSProperties)}
      >
        {children}
      </div>
    </section>
  );
}
