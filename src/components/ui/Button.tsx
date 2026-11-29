import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { IconSlot } from './IconSlot';
import { Spinner } from './Spinner';
import { buttonClass, type ButtonStyle } from './styles';
import { CheckMark } from './SuccessCheck';

export interface ButtonProps extends ComponentProps<'button'>, ButtonStyle {
  icon?: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
  swap?: boolean;
  done?: boolean;
}

const swapLayer = 'ease-out transition-[opacity,translate,scale,filter] duration-(--duration-base)';

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  loadingLabel,
  swap = false,
  done = false,
  fullWidth = false,
  className,
  children,
  type = 'button',
  onClick,
  ...props
}: ButtonProps) {
  const { t } = useTranslation();
  const busy = loading || done;
  const iconSlot = icon && <IconSlot>{icon}</IconSlot>;
  return (
    <button
      type={type}
      aria-disabled={busy || undefined}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (busy) event.preventDefault();
        else onClick?.(event);
      }}
      className={cx(buttonClass({ variant, size, fullWidth }), swap && 'relative', className)}
      {...props}
    >
      {swap ? (
        <>
          <span
            className={cx(
              swapLayer,
              'inline-flex items-center gap-2',
              busy && '-translate-y-2 opacity-0 blur-[2px]',
            )}
          >
            {iconSlot}
            {children}
          </span>
          <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
            {loading && !done && (
              <Spinner
                className={cx(
                  swapLayer,
                  'col-start-1 row-start-1 starting:translate-y-2 starting:scale-90 starting:opacity-0',
                )}
              />
            )}
            {done && <CheckMark className="col-start-1 row-start-1 size-5" />}
          </span>
        </>
      ) : (
        <>
          {loading ? <Spinner /> : iconSlot}
          {children}
        </>
      )}
      {loading && <span className="sr-only">, {loadingLabel ?? t('status.loading')}</span>}
    </button>
  );
}
