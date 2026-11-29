import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  LuCalendarClock,
  LuChevronDown,
  LuClipboardPlus,
  LuFileCheck2,
  LuFlaskConical,
  LuHeartPulse,
  LuNotebookPen,
  LuStethoscope,
} from 'react-icons/lu';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { Note } from '@components/bookings/BookingDetails';
import { bookingStatus } from '@components/bookings/booking-display';
import { RecordStatusChip } from '@components/bookings/RecordStatusChip';
import { Button, Collapse, StatusChip } from '@components/ui';
import { softTones, type SoftTone } from '@components/ui/styles';
import { NOTE_KEYS } from '@constants/visit-record';
import { visitTypeLabels } from '@constants/visit-types';
import { cx } from '@lib/cx';
import { formatDate, formatDateTime } from '@lib/date';
import { formatMeasurement, formatPressure } from '@lib/number';
import type { EntryOf, TimelineEntry } from './chart-api';

const LOOKS: Record<TimelineEntry['type'], { icon: IconType; tone: SoftTone }> = {
  appointment: { icon: LuStethoscope, tone: 'info' },
  exam: { icon: LuFlaskConical, tone: 'accent' },
  result: { icon: LuFileCheck2, tone: 'success' },
  metric: { icon: LuHeartPulse, tone: 'warning' },
  clinical_note: { icon: LuNotebookPen, tone: 'info' },
  exam_request: { icon: LuClipboardPlus, tone: 'accent' },
  follow_up: { icon: LuCalendarClock, tone: 'neutral' },
};

interface Described {
  title: string;
  meta: string;
  note?: string | undefined;
  chip?: ReactNode;
  details?: ReactNode;
}

function Status({ entry }: { entry: EntryOf<'appointment'> | EntryOf<'exam'> }) {
  const status = bookingStatus({ status: entry.status, startsAt: entry.at }, 'doctor');
  return <StatusChip tone={status.tone}>{status.label}</StatusChip>;
}

function NoteDetails({ entry }: { entry: EntryOf<'clinical_note'> }) {
  const { t } = useTranslation('visitRecord');
  const notes = NOTE_KEYS.flatMap((key) => {
    const text = entry[key];
    return text ? [{ key, text }] : [];
  });
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {notes.map(({ key, text }) => (
        <Note key={key} label={t(`note.${key}`)}>
          {text}
        </Note>
      ))}
    </dl>
  );
}

function Expandable({ children }: { children: ReactNode }) {
  const { t } = useTranslation('patientChart');
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((current) => !current)}
        className="-ms-3 mt-1 self-start"
      >
        {t(open ? 'timeline.hideRecord' : 'timeline.showRecord')}
        <LuChevronDown
          aria-hidden
          className={cx(
            'size-4 motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-in-out',
            open && 'rotate-180',
          )}
        />
      </Button>
      <Collapse id={id} open={open} className="pt-1">
        {children}
      </Collapse>
    </>
  );
}

function useDescribe() {
  const { t } = useTranslation('patientChart');
  const author = (entry: { own: boolean; doctor: { fullName: string } }) =>
    entry.own ? t('timeline.byYou') : entry.doctor.fullName;
  return (entry: TimelineEntry): Described => {
    switch (entry.type) {
      case 'appointment':
        return {
          title: `${entry.specialty.name} · ${visitTypeLabels[entry.visitType]}`,
          meta: entry.own ? t('timeline.you') : entry.doctor.fullName,
          note: entry.cancellation?.reason
            ? t('timeline.cancelReason', { reason: entry.cancellation.reason })
            : undefined,
          chip: (
            <>
              <Status entry={entry} />
              {entry.attendanceConfirmedAt && (
                <AttendanceBadge confirmedAt={entry.attendanceConfirmedAt} compact />
              )}
            </>
          ),
        };
      case 'exam':
        return { title: entry.examType.name, meta: entry.unit.name, chip: <Status entry={entry} /> };
      case 'result':
        return {
          title: t('timeline.result', { exam: entry.examType.name }),
          meta: entry.amended
            ? t('timeline.amended', { version: entry.version })
            : t('timeline.resultArrived'),
        };
      case 'metric':
        return {
          title: t('timeline.metric'),
          meta: [
            entry.systolic !== null &&
              entry.diastolic !== null &&
              `${formatPressure(entry.systolic, entry.diastolic)} mmHg`,
            entry.weightKg !== null && `${formatMeasurement(entry.weightKg)} kg`,
          ]
            .filter(Boolean)
            .join(' · '),
        };
      case 'clinical_note':
        return {
          title: t('timeline.clinicalNote', { specialty: entry.specialty.name }),
          meta: author(entry),
          details: NOTE_KEYS.some((key) => entry[key]) ? <NoteDetails entry={entry} /> : undefined,
        };
      case 'exam_request':
        return {
          title: t('timeline.examRequest', { exam: entry.examType.name }),
          meta: author(entry),
          note: entry.note ?? undefined,
          chip: <RecordStatusChip status={entry.status} />,
        };
      case 'follow_up':
        return {
          title: t('timeline.followUp', { specialty: entry.specialty.name }),
          meta: `${t('timeline.followUpDue', { date: formatDate(entry.dueOn) })} · ${author(entry)}`,
          note: entry.note ?? undefined,
          chip: <RecordStatusChip status={entry.status} />,
        };
    }
  };
}

export function TimelineItem({ entry }: { entry: TimelineEntry }) {
  const { t } = useTranslation('patientChart');
  const describe = useDescribe();
  const { title, meta, note, chip, details } = describe(entry);
  const { icon: Icon, tone } = LOOKS[entry.type];
  return (
    <article className="flex items-start gap-3 px-4 py-3.5 lg:px-5">
      <span
        aria-hidden
        className={cx(
          softTones[tone],
          'inline-grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-[18px]',
        )}
      >
        <Icon />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-text-muted text-xs">
          <span className="sr-only">{t(`timeline.types.${entry.type}`)} · </span>
          <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
        </p>
        <p className="text-text text-sm font-semibold break-words">{title}</p>
        {meta && <p className="text-text-secondary text-sm break-words">{meta}</p>}
        {note && <p className="text-text-muted text-xs break-words">{note}</p>}
        {details && <Expandable>{details}</Expandable>}
      </div>
      {chip && <div className="flex shrink-0 flex-col items-end gap-1.5">{chip}</div>}
    </article>
  );
}
