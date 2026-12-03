import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LuCalendarCheck } from 'react-icons/lu';
import {
  ListPlaceholder,
  ListSkeleton,
  Loaded,
  QueryError,
  SectionCard,
  SectionLink,
  Swap,
} from '@components/ui';
import { doctorAgendaUrl, doctorAgendaVisitUrl } from '@constants/doctor-agenda';
import { HOME_ROWS } from '@constants/preview';
import type { DoctorAppointment } from '@lib/api/models';
import { AgendaRow, AgendaRows } from './AgendaRows';

export interface TodayAgendaProps {
  query: UseQueryResult<DoctorAppointment[]>;
  now: Date;
}

const nearest = (items: readonly DoctorAppointment[], now: Date, limit: number) => {
  const distance = ({ startsAt }: DoctorAppointment) => Math.abs(Date.parse(startsAt) - now.getTime());
  const kept = new Set(items.toSorted((a, b) => distance(a) - distance(b)).slice(0, limit));
  return items.filter((item) => kept.has(item));
};

const TODAY_FLOOR = 260;

export function TodayAgenda({ query, now }: TodayAgendaProps) {
  const { t } = useTranslation('doctorAgenda');
  const items = query.data;

  return (
    <SectionCard
      title={t('today.title')}
      flush
      floor={TODAY_FLOOR}
      aria-busy={query.isPending}
      action={
        <>
          {items && (
            <span className="text-text-muted text-[0.8125rem] whitespace-nowrap tabular-nums">
              {t('appointments', { count: items.length })}
            </span>
          )}
          <SectionLink to={doctorAgendaUrl()}>{t('today.seeAll')}</SectionLink>
        </>
      }
    >
      <Loaded when={!query.isPending} fallback={<ListSkeleton />} className="flex flex-1 flex-col">
        <Swap state={query.isError && !items ? 'error' : items?.length === 0 ? 'empty' : 'list'}>
          {query.isError && !items && (
            <QueryError padded error={query.error} onRetry={() => void query.refetch()} />
          )}
          {items?.length === 0 && (
            <ListPlaceholder pending={false} message={t('today.empty')} icon={<LuCalendarCheck />} />
          )}
          {items && items.length > 0 && (
            <AgendaRows
              items={nearest(items, now, HOME_ROWS.doctor.today)}
              now={now}
              showNow
              row={(appointment) => (
                <AgendaRow
                  appointment={appointment}
                  now={now}
                  to={doctorAgendaVisitUrl(appointment.startsAt, appointment.id)}
                />
              )}
            />
          )}
        </Swap>
      </Loaded>
    </SectionCard>
  );
}
