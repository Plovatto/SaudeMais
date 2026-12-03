import type { ReactNode, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  AnimatedList,
  Avatar,
  CardFooter,
  CountBadge,
  EmptyState,
  ListSkeleton,
  QueryError,
  RowText,
  SectionCard,
  SectionLink,
  Swap,
  type EmptyStateProps,
  type QueryErrorProps,
} from '@components/ui';
import { CARD_FOOTER_HEIGHT } from '@components/ui/styles';
import { LEVEL_ROW } from '@hooks/useLevelColumns';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';

const QUEUE_ROW_HEIGHT = 73;

export interface AppointmentQueueProps {
  title: string;
  total: number | undefined;
  items: DoctorAppointment[] | undefined;
  more: string;
  meta: (appointment: DoctorAppointment) => string;
  actions: (appointment: DoctorAppointment) => ReactNode;
  link: (appointment: DoctorAppointment) => string;
  badge: string;
  rows: number;
  paged?: boolean;
  empty: Pick<EmptyStateProps, 'icon' | 'title' | 'description'>;
  failure?: Pick<QueryErrorProps, 'error' | 'onRetry'> | undefined;
  sectionRef?: Ref<HTMLElement>;
  footer?: ReactNode;
  listKey?: string;
}

export function AppointmentQueue({
  title,
  total,
  items,
  more,
  meta,
  actions,
  link,
  badge,
  rows,
  paged = false,
  empty,
  failure,
  sectionRef,
  footer,
  listKey,
}: AppointmentQueueProps) {
  const { t } = useTranslation(['doctorAgenda', 'common']);
  return (
    <SectionCard
      ref={sectionRef}
      tabIndex={-1}
      title={title}
      flush
      floor={rows * QUEUE_ROW_HEIGHT + (paged ? CARD_FOOTER_HEIGHT : 0)}
      aria-busy={items === undefined}
      action={
        total !== undefined &&
        total > 0 && (
          <>
            <CountBadge inline className={badge}>
              {total}
            </CountBadge>
            <span className="sr-only">{t('queue.total', { total })}</span>
            {items && total > items.length && (
              <SectionLink to={more}>{t('common:actions.seeAll')}</SectionLink>
            )}
          </>
        )
      }
    >
      <Swap state={items?.length ? 'list' : failure && !items ? 'error' : items ? 'empty' : 'loading'}>
        {items?.length ? (
          <AnimatedList
            key={listKey}
            items={items}
            getKey={(appointment) => String(appointment.id)}
            className="divide-border divide-y"
            itemClassName={cx(
              'flex flex-wrap items-center gap-x-3.5 gap-y-2.5 px-4 py-3 max-[560px]:gap-y-[22px] max-[560px]:pt-[18px] max-[560px]:pb-5 lg:px-5 lg:py-3.5',
              LEVEL_ROW,
            )}
            renderItem={(appointment) => (
              <>
                <Link
                  to={link(appointment)}
                  className="group rounded-field flex min-h-11 min-w-0 flex-1 items-center gap-3.5 text-start max-[560px]:basis-full"
                >
                  <Avatar name={appointment.patient.fullName} seed={appointment.patient.id} />
                  <RowText
                    title={
                      <>
                        {appointment.patient.fullName}
                        <span className="sr-only">{t('common:actions.seeDetails')}</span>
                      </>
                    }
                    meta={meta(appointment)}
                    titleClassName="group-hover:text-role-text transition-colors duration-(--duration-fast)"
                    metaClassName="tabular-nums"
                  />
                </Link>
                <div className="flex shrink-0 gap-2 max-[560px]:grid max-[560px]:min-w-0 max-[560px]:basis-full max-[560px]:auto-cols-fr max-[560px]:grid-flow-col max-[560px]:*:w-full max-[560px]:*:px-2 max-[560px]:*:text-sm max-[560px]:*:whitespace-normal max-lg:*:min-h-11 min-[561px]:*:min-w-28">
                  {actions(appointment)}
                </div>
              </>
            )}
          />
        ) : failure && !items ? (
          <QueryError padded {...failure} />
        ) : items ? (
          <EmptyState {...empty} className="my-auto gap-5 py-[60px]" />
        ) : (
          <ListSkeleton />
        )}
      </Swap>
      {footer && <CardFooter>{footer}</CardFooter>}
    </SectionCard>
  );
}
