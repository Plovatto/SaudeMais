import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pagination, Reveal } from '@components/ui';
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
            link={(appointment) =>
              doctorAgendaRecordUrl(
                appointment.startsAt,
                appointment.id,
                (shown.page - 1) * PAGE_SIZE + shown.items.indexOf(appointment),
                today,
              )
            }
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
