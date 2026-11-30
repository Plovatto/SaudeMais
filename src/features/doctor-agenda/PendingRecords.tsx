import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pagination, Reveal } from '@components/ui';
import { AGENDA_TABS, doctorAgendaUrl } from '@constants/doctor-agenda';
import type { DoctorAppointment } from '@lib/api/models';
import { MINUTE_MS } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { AppointmentQueue } from './AppointmentQueue';
import { COMPLETE, NO_SHOW } from './decisions';
import { DecisionButton, type DecisionState } from './DecisionButton';
import { doctorApi, type AgendaParams } from './doctor-api';

export const PENDING_RECORDS_PAGE_SIZE = 5;

export interface PendingRecordsProps {
  meta: (appointment: DoctorAppointment) => string;
  onView: (appointment: DoctorAppointment) => void;
  decisions: (appointment: DoctorAppointment) => DecisionState;
  className?: string;
}

export function PendingRecords({ meta, onView, decisions, className }: PendingRecordsProps) {
  const { t } = useTranslation('doctorAgenda');
  const [page, setPage] = useState(1);
  const params: AgendaParams = { tab: 'awaiting', page, pageSize: PENDING_RECORDS_PAGE_SIZE };
  const query = useQuery({
    queryKey: queryKeys.doctor.appointments(params),
    queryFn: ({ signal }) => doctorApi.list(params, signal),
    placeholderData: keepPreviousData,
    refetchInterval: MINUTE_MS,
  });
  const data = query.data;
  const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / PENDING_RECORDS_PAGE_SIZE));
  if (data && !query.isPlaceholderData && page > lastPage) setPage(lastPage);

  return (
    <Reveal value={data && data.total > 0 ? data : null} className="[--reveal-gap:--spacing(4)]">
      {(shown) => (
        <div className={className}>
          <AppointmentQueue
            title={t('home.pendingRecords')}
            total={shown.total}
            items={shown.items}
            listKey={String(shown.page)}
            more={doctorAgendaUrl(AGENDA_TABS.awaiting)}
            meta={meta}
            onView={onView}
            badge="bg-warning-soft text-warning-text"
            placeholder={null}
            actions={(appointment) => (
              <>
                <DecisionButton
                  decision={NO_SHOW}
                  variant="secondary"
                  icon={null}
                  size="sm"
                  appointment={appointment}
                  {...decisions(appointment)}
                />
                <DecisionButton
                  decision={COMPLETE}
                  variant="primary"
                  icon={null}
                  size="sm"
                  appointment={appointment}
                  {...decisions(appointment)}
                />
              </>
            )}
            footer={
              <Pagination
                label={t('home.pendingRecordsPages')}
                page={Math.min(page, lastPage)}
                totalPages={lastPage}
                onPageChange={setPage}
              />
            }
          />
        </div>
      )}
    </Reveal>
  );
}
