import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowLeft } from 'react-icons/lu';
import { Link } from 'react-router';
import { parentUrl } from '@constants/areas';
import { Morph } from '@components/ui';
import { useCanonicalPathname } from '@hooks/useCanonicalPathname';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { cx } from '@lib/cx';
import { PageTitle } from './PageTitle';

export interface PageHeaderProps {
  title: string;
  subtitle?: string | undefined;
  action?: ReactNode;
  back?: boolean;
  backFallback?: string;
  className?: string;
  morph?: string | undefined;
}

export function PageHeader({
  title,
  subtitle,
  action,
  back = false,
  backFallback,
  className,
  morph,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const pathname = useCanonicalPathname();
  const localize = useLocalizedPath();
  const parent = (back ? backFallback : undefined) ?? parentUrl(pathname);
  const target = parent && localize(parent);
  return (
    <header
      className={cx(
        'mb-4 flex flex-wrap items-start gap-y-5 py-1 lg:mb-6 lg:items-end lg:gap-4',
        target ? 'gap-x-1.5' : 'gap-x-2.5',
        className,
      )}
    >
      {target && (
        <Link
          to={target}
          aria-label={t('actions.back')}
          className="text-text-secondary can-hover:bg-surface-strong rounded-field relative -my-1 -ms-2 grid size-[34px] shrink-0 place-items-center transition-colors duration-(--duration-fast) after:absolute after:-inset-[5px] lg:-mt-px lg:-mb-1 lg:self-start lg:in-data-shell:hidden print:hidden"
        >
          <LuArrowLeft aria-hidden className="size-[18px]" />
        </Link>
      )}
      <div className="min-w-0 flex-1 basis-0 lg:basis-60">
        <Morph name={morph}>
          <PageTitle>{title}</PageTitle>
        </Morph>
        {subtitle && (
          <p className="text-text-muted mt-0.5 line-clamp-2 text-[0.8125rem] text-pretty lg:mt-1 lg:line-clamp-none lg:text-sm lg:leading-normal">
            {subtitle}
          </p>
        )}
      </div>
      {action && (
        <div className="flex shrink-0 gap-2 max-lg:basis-full max-lg:flex-wrap max-lg:not-has-[>:not(.max-lg:hidden)]:hidden max-lg:[&_svg]:size-[18px] max-lg:[&>*]:min-h-[50px] max-lg:[&>*]:flex-1 max-lg:[&>*]:rounded-[14px] max-lg:[&>*]:text-[0.9375rem]">
          {action}
        </div>
      )}
    </header>
  );
}
