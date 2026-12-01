import type { ReactNode, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  AnimatedList,
  Avatar,
  CardFooter,
  CountBadge,
  RowText,
  SectionCard,
  SectionLink,
  Swap,
} from '@components/ui';
import { LEVEL_ROW } from '@hooks/useLevelColumns';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';

export interface AppointmentQueueProps {
  title: string;
  total: number | undefined;
  items: DoctorAppointment[] | undefined;
  more: string;
  meta: (appointment: DoctorAppointment) => string;
  actions: (appointment: DoctorAppointment) => ReactNode;
  link: (appointment: DoctorAppointment) => string;
  badge: string;
  placeholder: ReactNode;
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
  placeholder,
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
      <Swap state={items?.length ? 'list' : 'placeholder'}>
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
                <div className="max-[560px]:*:rounded-tile flex shrink-0 gap-2 max-[560px]:grid max-[560px]:min-w-0 max-[560px]:basis-full max-[560px]:auto-cols-fr max-[560px]:grid-flow-col max-[560px]:gap-2.5 max-[560px]:*:min-h-[46px] max-[560px]:*:w-full max-[560px]:*:px-2 max-[560px]:*:text-[0.9375rem] max-[560px]:*:whitespace-normal max-lg:*:min-h-11 min-[561px]:*:min-w-28">
                  {actions(appointment)}
                </div>
              </>
            )}
          />
        ) : (
          placeholder
        )}
      </Swap>
      {footer && <CardFooter>{footer}</CardFooter>}
    </SectionCard>
  );
}
