import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { LuCalendar, LuHourglass } from 'react-icons/lu';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Chevron, IconSlot, QueryError, Skeleton, Swap } from '@components/ui';
import { lift, overline, softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { DateTile } from './DateTile';

const cardClass = 'rounded-card border-border bg-surface flex flex-col gap-3.5 border px-5 pt-[18px] pb-5';

const nextLabel = cx(overline, 'text-[0.71875rem] font-[650]');

const whenClass =
  'text-text text-[1.0625rem]/[1.25] font-bold tracking-[-0.015em] min-[561px]:text-xl/[1.25]';

type Target = { to: string; onOpen?: undefined } | { to?: undefined; onOpen: () => void };

export type NextItem = Target & {
  startsAt: string;
  when: string;
  detail: string;
  tag?: ReactNode;
  action?: ReactNode;
};

export interface NextCardProps {
  label: string;
  query: UseQueryResult<unknown>;
  next: NextItem | undefined;
  empty: { title: string; text: string; action?: { to: string; label: string } | undefined };
}

function NextBody({ label, query, next, empty }: NextCardProps) {
  const { t } = useTranslation(['bookings', 'common']);
  if (query.isPending)
    return (
      <div aria-hidden className={cx(cardClass, 'shadow-card')}>
        <Skeleton className="h-3.5 w-36" />
        <div className="flex items-center gap-3.5 min-[561px]:gap-[18px]">
          <Skeleton className="rounded-card size-[60px] shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-3.5 w-3/4" />
          </div>
        </div>
      </div>
    );
  if (query.isError && !query.data)
    return <QueryError error={query.error} onRetry={() => void query.refetch()} />;
  if (!next) {
    return (
      <section aria-label={label} className={cx(cardClass, 'shadow-card')}>
        <p className={nextLabel}>{label}</p>
        <div className="flex items-center gap-3.5">
          <IconSlot className={cx(softTones.neutral, 'rounded-field size-11 justify-center text-xl')}>
            <LuCalendar />
          </IconSlot>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-text text-[0.9375rem]/[1.35] font-semibold">{empty.title}</p>
            <p className="text-text-secondary text-[0.8125rem]">{empty.text}</p>
          </div>
        </div>
        {empty.action && (
          <Link
            to={empty.action.to}
            className={cx(
              softTones.warning,
              'group rounded-field can-hover:bg-warning-soft/70 flex items-center gap-2.5 px-3.5 py-2.5 text-[0.8125rem] font-semibold transition-colors duration-(--duration-fast)',
            )}
          >
            <LuHourglass aria-hidden className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">{empty.action.label}</span>
            <Chevron className="text-current" />
          </Link>
        )}
      </section>
    );
  }
  const withAction = next.action !== undefined;
  const className = cx(
    cardClass,
    !withAction && lift,
    'shadow-raised group can-hover:border-role-soft-strong can-hover:shadow-overlay w-full min-w-0 text-start',
  );
  const content = (
    <>
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <span className={cx(nextLabel, 'min-w-0 wrap-break-word')}>{label}</span>
        {next.tag}
      </span>
      <span className="flex items-center gap-3.5 min-[561px]:gap-[18px]">
        <DateTile startsAt={next.startsAt} size="lg" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={cx(whenClass, 'tabular-nums')}>{next.when}</span>
          <span className="text-text-secondary truncate text-sm">{next.detail}</span>
        </span>
        <span className="sr-only">{t('common:actions.seeDetails')}</span>
        <Chevron />
      </span>
    </>
  );
  const target = cx(className, withAction && 'pb-[78px]');
  const card =
    next.to !== undefined ? (
      <Link to={next.to} className={target}>
        {content}
      </Link>
    ) : (
      <button type="button" aria-haspopup="dialog" onClick={next.onOpen} className={target}>
        {content}
      </button>
    );
  if (!withAction) return card;
  return (
    <div className={cx(lift, 'relative')}>
      {card}
      <div className="absolute inset-x-5 bottom-5 flex">{next.action}</div>
    </div>
  );
}

export function NextCard(props: NextCardProps) {
  const { query, next } = props;
  const state = query.isPending
    ? 'loading'
    : query.isError && !query.data
      ? 'error'
      : next
        ? 'next'
        : 'empty';
  return (
    <Swap state={state}>
      <NextBody {...props} />
    </Swap>
  );
}
