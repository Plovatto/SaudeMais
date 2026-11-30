import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ListMessage,
  ListSkeleton,
  Loaded,
  QueryError,
  SectionCard,
  SectionLink,
  Swap,
} from '@components/ui';
import { doctorAgendaUrl } from '@constants/doctor-agenda';
import type { DoctorAppointment } from '@lib/api/models';
import { AgendaRow, AgendaRows } from './AgendaRows';
import type { DecisionState } from './DecisionButton';
import { visitStepOf } from './visit-progress';
import { VisitStep } from './VisitStep';

export interface TodayAgendaProps {
  query: UseQueryResult<DoctorAppointment[]>;
  now: Date;
  onView: (appointment: DoctorAppointment) => void;
  decisions: (appointment: DoctorAppointment) => DecisionState;
}

export function TodayAgenda({ query, now, onView, decisions }: TodayAgendaProps) {
  const { t } = useTranslation('doctorAgenda');
  const items = query.data;

  return (
    <SectionCard
      title={t('today.title')}
      flush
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
      <Loaded when={!query.isPending} fallback={<ListSkeleton />}>
        <Swap state={query.isError && !items ? 'error' : items?.length === 0 ? 'empty' : 'list'}>
          {query.isError && !items && (
            <QueryError padded error={query.error} onRetry={() => void query.refetch()} />
          )}
          {items?.length === 0 && <ListMessage>{t('today.empty')}</ListMessage>}
          {items && items.length > 0 && (
            <AgendaRows
              items={items}
              now={now}
              showNow
              row={(appointment) => (
                <AgendaRow
                  appointment={appointment}
                  now={now}
                  onView={onView}
                  step={
                    visitStepOf(appointment) ? (
                      <VisitStep appointment={appointment} {...decisions(appointment)} />
                    ) : undefined
                  }
                />
              )}
            />
          )}
        </Swap>
      </Loaded>
    </SectionCard>
  );
}
