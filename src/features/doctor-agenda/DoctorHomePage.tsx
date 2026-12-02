import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarDays, LuCheck, LuClock } from 'react-icons/lu';
import { NextCard, type NextItem } from '@components/bookings/NextCard';
import { HomeColumns } from '@components/layout/HomeColumns';
import { PageTitle } from '@components/layout/PageTitle';
import { HomeNotice } from '@components/notifications/LastNotification';
import {
  Button,
  EmptyState,
  ListSkeleton,
  QueryError,
  QuickActions,
  stagger,
  Swap,
  type QuickAction,
} from '@components/ui';
import { areas } from '@constants/areas';
import { AGENDA_TABS, doctorAgendaUrl, doctorAgendaVisitUrl } from '@constants/doctor-agenda';
import { HOME_ROWS } from '@constants/preview';
import { visitTypeLabels } from '@constants/visit-types';
import { useNow } from '@hooks/useNow';
import { doctorHomeQuery } from '@lib/api/home-api';
import type { DoctorAppointment } from '@lib/api/models';
import { civilDateInSaoPaulo, formatShortDay, formatTime, MINUTE_MS, whenText } from '@lib/date';
import { AppointmentQueue } from './AppointmentQueue';
import { CONFIRM } from './decisions';
import { ActionTarget, DecisionButton } from './DecisionButton';
import { agendaRangeQuery, nextAppointmentQuery } from './doctor-api';
import { InsightsSummary } from './DoctorInsights';
import { PendingRecords } from './PendingRecords';
import { TodayAgenda } from './TodayAgenda';
import { useAppointmentActions } from './useAppointmentActions';

const DOCTOR = areas.doctor.base;

const quickActions = (t: TFunction<'doctorAgenda'>): readonly QuickAction[] => [
  {
    to: doctorAgendaUrl(),
    title: t('home.openAgenda'),
    hint: t('home.openAgendaHint'),
    icon: LuCalendarDays,
    primary: true,
  },
  {
    to: `${DOCTOR}/disponibilidade`,
    title: t('home.schedule'),
    hint: t('home.scheduleHint'),
    icon: LuClock,
  },
];

const untilText = (t: TFunction<'doctorAgenda'>, minutes: number) => {
  if (minutes < 60) return t('home.inMinutes', { minutes });
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? t('home.inHoursMinutes', { hours, minutes: rest }) : t('home.inHours', { hours });
};

const dayOf = (iso: string) => civilDateInSaoPaulo(new Date(iso));

const visitLink = ({ startsAt, id }: DoctorAppointment) => doctorAgendaVisitUrl(startsAt, id);

export function DoctorHomePage() {
  const { t } = useTranslation(['doctorAgenda', 'common']);
  const now = useNow();
  const today = civilDateInSaoPaulo(now);
  const home = useQuery({ ...doctorHomeQuery, refetchInterval: MINUTE_MS });
  const next = useQuery(nextAppointmentQuery(today));
  const day = useQuery(agendaRangeQuery(today));
  const requests = useRef<HTMLElement>(null);
  const actions = useAppointmentActions(requests);
  const data = home.data;
  const decisionState = (appointment: DoctorAppointment) => ({
    pending: actions.pendingFor(appointment.id),
    busy: actions.busy,
    onDecide: actions.decide,
  });
  const decisionProps = (appointment: DoctorAppointment) => ({
    ...decisionState(appointment),
    appointment,
    size: 'sm' as const,
  });
  const when = (iso: string) =>
    dayOf(iso) === today ? t('home.todayAt', { time: formatTime(iso) }) : whenText(iso);
  const meta = (appointment: DoctorAppointment) =>
    [visitTypeLabels[appointment.visitType], when(appointment.startsAt)].join(' · ');

  const nextItem = (appointment: DoctorAppointment): NextItem => {
    const isToday = dayOf(appointment.startsAt) === today;
    const minutes = Math.max(
      0,
      Math.ceil((new Date(appointment.startsAt).getTime() - now.getTime()) / MINUTE_MS),
    );
    return {
      to: visitLink(appointment),
      startsAt: appointment.startsAt,
      when: `${isToday ? t('home.today') : formatShortDay(appointment.startsAt)} · ${formatTime(appointment.startsAt)}`,
      detail: `${appointment.patient.fullName} · ${visitTypeLabels[appointment.visitType]}`,
      tag: isToday && (
        <span className="bg-role-soft text-role-text inline-flex items-center gap-[5px] rounded-full px-2.5 py-[3px] text-xs font-semibold whitespace-nowrap tabular-nums">
          <LuClock aria-hidden className="size-3" />
          {untilText(t, minutes)}
        </span>
      ),
    };
  };

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <PageTitle className="sr-only">{t('home.title')}</PageTitle>
      <HomeNotice notification={data?.lastNotification} pending={home.isPending} role="doctor" />
      <HomeColumns
        main={
          <>
            <div className={stagger(0)}>
              <NextCard
                label={t('home.next')}
                query={next}
                next={next.data ? nextItem(next.data) : undefined}
                empty={{
                  title: t('home.nextEmptyTitle'),
                  text: t('home.nextEmptyText'),
                }}
              />
            </div>
            <PendingRecords className={stagger(1)} meta={meta} decisions={decisionState} />
            <div className={stagger(2)}>
              <AppointmentQueue
                sectionRef={requests}
                title={t('home.requests')}
                total={data?.counts.pending}
                items={data?.pending.slice(0, HOME_ROWS.doctor.requests)}
                more={doctorAgendaUrl(AGENDA_TABS.pending)}
                meta={meta}
                link={visitLink}
                badge="bg-role-strong text-on-role"
                placeholder={
                  <Swap state={home.isError && !data ? 'error' : data ? 'empty' : 'loading'}>
                    {home.isError && !data ? (
                      <QueryError padded error={home.error} onRetry={() => void home.refetch()} />
                    ) : data ? (
                      <EmptyState
                        icon={<LuCheck />}
                        title={t('home.allConfirmed')}
                        description={t('home.allConfirmedHint')}
                        className="gap-5 py-[60px]"
                      />
                    ) : (
                      <ListSkeleton />
                    )}
                  </Swap>
                }
                actions={(appointment) => (
                  <>
                    {appointment.actions.canCancel && (
                      <Button
                        variant="danger-soft-outline"
                        size="sm"
                        onClick={() => actions.cancel(appointment)}
                      >
                        {t('detail.decline')}
                        <ActionTarget appointment={appointment} />
                      </Button>
                    )}
                    <DecisionButton
                      decision={CONFIRM}
                      variant="primary"
                      icon={<LuCheck />}
                      {...decisionProps(appointment)}
                    />
                  </>
                )}
              />
            </div>
          </>
        }
        side={
          <>
            <div className={stagger(3)}>
              <QuickActions label={t('home.shortcuts')} actions={quickActions(t)} />
            </div>
            <div className={stagger(4)}>
              <TodayAgenda query={day} now={now} />
            </div>
          </>
        }
      />
      <div className={stagger(5)}>
        <InsightsSummary />
      </div>
      {actions.dialogs}
    </div>
  );
}
