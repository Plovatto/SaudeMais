import type { HTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@components/layout/Logo';
import { SITE_NAME } from '@config/site';
import { cx } from '@lib/cx';

interface PushNoticeProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  body: string;
}

export function PushNotice({ title, body, className, ...rest }: PushNoticeProps) {
  const { t } = useTranslation('landing');
  return (
    <div {...rest} className={cx('flex items-start gap-3', className)}>
      <span className="bg-role-strong text-on-role grid size-9 shrink-0 place-items-center rounded-[0.625rem]">
        <Logo className="w-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-text-secondary flex items-center justify-between gap-2 text-[0.6875rem]">
          <span className="font-semibold tracking-[0.04em] uppercase">{SITE_NAME}</span>
          <span>{t('hero.result.time')}</span>
        </span>
        <span className="truncate text-sm font-semibold">{title}</span>
        <span className="text-text-secondary truncate text-xs">{body}</span>
      </span>
    </div>
  );
}
