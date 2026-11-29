import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuLock } from 'react-icons/lu';
import { Note } from '@components/bookings/BookingDetails';
import { RecordStatusChip } from '@components/bookings/RecordStatusChip';
import { IconSlot, StatusChip } from '@components/ui';
import { overline } from '@components/ui/styles';
import { NOTE_KEYS } from '@constants/visit-record';
import { formatDate, formatDateTime } from '@lib/date';
import { formatMeasurement, formatPressure } from '@lib/number';
import type { EncounterOf } from './chart-api';

type Appointment = EncounterOf<'appointment'>;

const noteTexts = (note: Appointment['note']) =>
  NOTE_KEYS.flatMap((key) => {
    const text = note?.[key];
    return text ? [{ key, text }] : [];
  });

export const hasDetails = (encounter: Appointment) =>
  encounter.restricted ||
  Boolean(encounter.cancellation?.reason) ||
  noteTexts(encounter.note).length > 0 ||
  encounter.examRequests.length > 0 ||
  encounter.followUp !== null ||
  encounter.documents.length > 0 ||
  encounter.metrics !== null;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h5 className={overline}>{title}</h5>
      {children}
    </section>
  );
}

const itemRow = 'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm';

function Metrics({ metrics }: { metrics: NonNullable<Appointment['metrics']> }) {
  const { t } = useTranslation('encounters');
  const values = [
    metrics.systolic !== null &&
      metrics.diastolic !== null && {
        key: 'pressure',
        label: t('details.pressure'),
        value: `${formatPressure(metrics.systolic, metrics.diastolic)} mmHg`,
      },
    metrics.weightKg !== null && {
      key: 'weight',
      label: t('details.weight'),
      value: `${formatMeasurement(metrics.weightKg)} kg`,
    },
  ].filter((item) => item !== false);
  return (
    <dl className="grid grid-cols-2 gap-2 text-sm sm:max-w-sm">
      {values.map(({ key, label, value }) => (
        <div key={key} className="bg-surface-muted rounded-field flex flex-col gap-0.5 px-3 py-2">
          <dt className="text-text-secondary text-xs font-semibold">{label}</dt>
          <dd className="text-text font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EncounterDetails({ encounter }: { encounter: Appointment }) {
  const { t } = useTranslation(['encounters', 'visitRecord', 'documents']);
  const notes = noteTexts(encounter.note);
  const { examRequests, followUp, documents, metrics, cancellation } = encounter;
  return (
    <div className="border-border flex flex-col gap-5 border-t pt-4">
      {cancellation?.reason && (
        <dl className="text-sm">
          <Note label={t('details.cancelReason')}>{cancellation.reason}</Note>
        </dl>
      )}
      {encounter.restricted && (
        <p className="text-text-secondary flex items-start gap-2 text-sm">
          <IconSlot className="text-text-muted mt-0.5">
            <LuLock />
          </IconSlot>
          {t('details.restricted')}
        </p>
      )}
      {notes.length > 0 && (
        <Section title={t('details.note')}>
          <dl className="grid gap-2 text-sm lg:grid-cols-2">
            {notes.map(({ key, text }) => (
              <Note key={key} label={t(`visitRecord:note.${key}`)}>
                {text}
              </Note>
            ))}
          </dl>
        </Section>
      )}
      {examRequests.length > 0 && (
        <Section title={t('details.exams')}>
          <ul className="divide-border divide-y">
            {examRequests.map((request) => (
              <li key={request.id} className={itemRow}>
                <span className="flex min-w-0 flex-col">
                  <span className="text-text font-medium break-words">{request.examType.name}</span>
                  {request.note && (
                    <span className="text-text-muted text-xs break-words">{request.note}</span>
                  )}
                </span>
                <RecordStatusChip status={request.status} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {followUp && (
        <Section title={t('details.followUp')}>
          <div className={itemRow}>
            <span className="flex min-w-0 flex-col">
              <span className="text-text font-medium break-words">{followUp.specialty.name}</span>
              <span className="text-text-secondary text-xs">
                {t('details.followUpDue', { date: formatDate(followUp.dueOn) })}
              </span>
              {followUp.note && <span className="text-text-muted text-xs break-words">{followUp.note}</span>}
            </span>
            <RecordStatusChip status={followUp.status} />
          </div>
        </Section>
      )}
      {documents.length > 0 && (
        <Section title={t('details.documents')}>
          <ul className="divide-border divide-y">
            {documents.map((document) => (
              <li key={document.id} className={itemRow}>
                <span className="flex min-w-0 flex-col">
                  <span className="text-text font-medium">{t(`documents:kindsShort.${document.kind}`)}</span>
                  <time dateTime={document.issuedAt} className="text-text-secondary text-xs">
                    {formatDateTime(document.issuedAt)}
                  </time>
                </span>
                {document.revoked && <StatusChip tone="danger">{t('details.revoked')}</StatusChip>}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {metrics && (
        <Section title={t('details.metrics')}>
          <Metrics metrics={metrics} />
        </Section>
      )}
    </div>
  );
}
