import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuClipboardCheck } from 'react-icons/lu';
import { Pagination } from '@components/ui';
import { AGENDA_TABS, doctorAgendaRecordUrl, doctorAgendaUrl } from '@constants/doctor-agenda';
import { HOME_ROWS } from '@constants/preview';
import { useToday } from '@hooks/useToday';
import type { DoctorAppointment } from '@lib/api/models';
import { MINUTE_MS } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { AppointmentQueue } from './AppointmentQueue';
import { COMPLETE, NO_SHOW } from './decisions';
import { DecisionButton, type DecisionState } from './DecisionButton';
import { doctorApi, type AgendaParams } from './doctor-api';

const PAGE_SIZE = HOME_ROWS.doctor.records;

export interface PendingRecordsProps {
  meta: (appointment: DoctorAppointment) => string;
  decisions: (appointment: DoctorAppointment) => DecisionState;
  className?: string;
}

export function PendingRecords({ meta, decisions, className }: PendingRecordsProps) {
  const { t } = useTranslation('doctorAgenda');
  const today = useToday();
  const [page, setPage] = useState(1);
  const params: AgendaParams = { tab: 'awaiting', page, pageSize: PAGE_SIZE };
  const query = useQuery({
    queryKey: queryKeys.doctor.appointments(params),
    queryFn: ({ signal }) => doctorApi.list(params, signal),
    placeholderData: keepPreviousData,
    refetchInterval: MINUTE_MS,
  });
  const data = query.data;
  const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  if (data && !query.isPlaceholderData && page > lastPage) setPage(lastPage);
  const shownPage = data?.page ?? page;

  return (
    <div className={className}>
      <AppointmentQueue
        title={t('home.pendingRecords')}
        total={data?.total}
        items={data?.items}
        listKey={String(shownPage)}
        more={doctorAgendaUrl(AGENDA_TABS.awaiting)}
        meta={meta}
        link={(appointment) =>
          doctorAgendaRecordUrl(
            appointment.startsAt,
            appointment.id,
            (shownPage - 1) * PAGE_SIZE + (data?.items.indexOf(appointment) ?? 0),
            today,
          )
        }
        badge="bg-warning-soft text-warning-text"
        rows={PAGE_SIZE}
        paged
        empty={{
          icon: <LuClipboardCheck />,
          title: t('home.noPendingRecords'),
          description: t('home.noPendingRecordsHint'),
        }}
        failure={query.isError ? { error: query.error, onRetry: () => void query.refetch() } : undefined}
        actions={(appointment) => (
          <>
            <DecisionButton
              decision={NO_SHOW}
              variant="danger-soft-outline"
              size="sm"
              appointment={appointment}
              {...decisions(appointment)}
            />
            <DecisionButton
              decision={COMPLETE}
              variant="primary"
              icon={<LuCheck />}
              size="sm"
              appointment={appointment}
              {...decisions(appointment)}
            />
          </>
        )}
        footer={
          lastPage > 1 && (
            <Pagination
              label={t('home.pendingRecordsPages')}
              page={Math.min(page, lastPage)}
              totalPages={lastPage}
              onPageChange={setPage}
            />
          )
        }
      />
    </div>
  );
}
