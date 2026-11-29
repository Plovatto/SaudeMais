import { useQuery } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuPencil } from 'react-icons/lu';
import { Note } from '@components/bookings/BookingDetails';
import { Button, QueryError, Skeleton, StatusChip, Swap } from '@components/ui';
import { overline } from '@components/ui/styles';
import type { DoctorAppointment } from '@lib/api/models';
import { formatDate, formatDateTime } from '@lib/date';
import { visitRecordQuery, type VisitRecord } from './doctor-api';
import { EditNoteDialog } from './EditNoteDialog';
import { NOTE_KEYS } from './record-schema';

const STATUS_TONES = { requested: 'warning', scheduled: 'info', done: 'success' } as const;

function RecordBody({ record }: { record: VisitRecord }) {
  const { t } = useTranslation('visitRecord');
  const notes = NOTE_KEYS.flatMap((key) => {
    const text = record.note?.[key];
    return text ? [{ key, text }] : [];
  });
  if (notes.length === 0 && record.examRequests.length === 0 && !record.followUp) {
    return <p className="text-text-secondary text-sm">{t('record.empty')}</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      {notes.length > 0 && (
        <dl className="flex flex-col gap-2">
          {notes.map(({ key, text }) => (
            <Note key={key} label={t(`note.${key}`)}>
              {text}
            </Note>
          ))}
        </dl>
      )}
      {record.examRequests.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className={overline}>{t('record.exams')}</h4>
          <ul className="divide-border flex flex-col divide-y">
            {record.examRequests.map((request) => (
              <li
                key={request.id}
                className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="text-text text-sm font-semibold break-words">{request.examType.name}</span>
                  {request.note && (
                    <span className="text-text-secondary text-[0.8125rem]">{request.note}</span>
                  )}
                </span>
                <StatusChip tone={STATUS_TONES[request.status]}>
                  {t(`record.status.${request.status}`)}
                </StatusChip>
              </li>
            ))}
          </ul>
        </div>
      )}
      {record.followUp && (
        <div className="flex flex-col gap-2">
          <h4 className={overline}>{t('record.followUp')}</h4>
          <div className="flex items-start justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className="text-text text-sm font-semibold tabular-nums">
                {t('record.followUpDue', {
                  date: formatDate(record.followUp.dueOn),
                  specialty: record.followUp.specialty.name,
                })}
              </span>
              {record.followUp.note && (
                <span className="text-text-secondary text-[0.8125rem]">{record.followUp.note}</span>
              )}
            </span>
            <StatusChip tone={STATUS_TONES[record.followUp.status]}>
              {t(`record.status.${record.followUp.status}`)}
            </StatusChip>
          </div>
        </div>
      )}
    </div>
  );
}

function RecordSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
    </div>
  );
}

export function VisitRecordPanel({ appointment }: { appointment: DoctorAppointment }) {
  const { t } = useTranslation('visitRecord');
  const titleId = useId();
  const editRef = useRef<HTMLButtonElement>(null);
  const query = useQuery(visitRecordQuery(appointment.id));
  const [editing, setEditing] = useState<VisitRecord | null>(null);
  const record = query.data;
  const state = record ? 'record' : query.isError ? 'error' : 'loading';
  return (
    <section
      aria-labelledby={titleId}
      aria-busy={query.isPending}
      className="border-border flex flex-col gap-3 border-t pt-[18px]"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="text-text text-[0.9375rem] font-semibold">
          {t('record.title')}
        </h3>
        {record?.canEdit && record.editableUntil ? (
          <Button
            ref={editRef}
            variant="secondary"
            size="sm"
            icon={<LuPencil />}
            onClick={() => setEditing(record)}
            aria-describedby={`${titleId}-until`}
          >
            {t('edit.action')}
          </Button>
        ) : (
          record && <StatusChip tone="neutral">{t('record.readOnly')}</StatusChip>
        )}
      </header>
      {record?.canEdit && record.editableUntil && (
        <p id={`${titleId}-until`} className="text-text-secondary -mt-2 text-[0.8125rem] tabular-nums">
          {t('record.editableUntil', { date: formatDateTime(record.editableUntil) })}
        </p>
      )}
      <Swap state={state}>
        {record ? (
          <RecordBody record={record} />
        ) : query.isError ? (
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <RecordSkeleton />
        )}
      </Swap>
      <EditNoteDialog
        appointmentId={appointment.id}
        record={editing}
        onClose={() => setEditing(null)}
        fallbackFocus={editRef}
      />
    </section>
  );
}
