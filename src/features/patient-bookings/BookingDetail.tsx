import type { TFunction } from 'i18next';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendar, LuClock, LuFileText, LuMapPin, LuPhone } from 'react-icons/lu';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { CancellationNote, PhoneLink } from '@components/bookings/BookingDetails';
import { bookingDocumentsQuery } from '@components/clinical-documents/documents-api';
import { PatientDocuments } from '@components/clinical-documents/PatientDocuments';
import { bookingStatus, bookingTitle, hasStarted, isMuted } from '@components/bookings/booking-display';
import { ConfirmAttendanceButton } from '@components/bookings/ConfirmAttendanceButton';
import { DateTile } from '@components/bookings/DateTile';
import { DetailTabs } from '@components/bookings/DetailTabs';
import { shownTabs, type DetailTab } from '@components/bookings/detail-tabs';
import { rescheduleBlockedNotes, reschedulesLeftText } from '@components/bookings/reschedule-text';
import {
  Button,
  ButtonLink,
  CloseButton,
  FormAlert,
  InfoList,
  Reveal,
  SheetMore,
  stagger,
  StatusChip,
  SuccessCheck,
  type InfoItem,
} from '@components/ui';
import { footerBar, headerBar, overline, pinnedFooter } from '@components/ui/styles';
import { areas, examResultUrl } from '@constants/areas';
import { cx } from '@lib/cx';
import type { PatientBooking } from '@lib/api/models';
import { formatDuration, formatLongDay, formatTime } from '@lib/date';
import { RatingSummary } from '@features/visit-ratings';
import { blockedNotes } from './booking-text';
import { instructionsQuery } from './bookings-api';
import { DoctorInstructions } from './DoctorInstructions';

const rescheduleUrl = ({ kind, id }: PatientBooking) =>
  `${areas.patient.base}/${kind === 'exam' ? 'exames' : 'consultas'}/${id}/reagendar`;

type Translate = TFunction<['bookings', 'common']>;

function tipsFor(booking: PatientBooking, t: Translate): { title: string; items: string[] } {
  if (!hasStarted(booking.startsAt) && (booking.status === 'pending' || booking.status === 'confirmed')) {
    return {
      title: t('detail.tips.before.title'),
      items: [
        t('detail.tips.before.arrive'),
        t(booking.kind === 'exam' ? 'detail.tips.before.bringIdExam' : 'detail.tips.before.bringId'),
        t('detail.tips.before.cancelEarly'),
      ],
    };
  }
  if (booking.hasResult) {
    return {
      title: t('detail.tips.result.title'),
      items: [t('detail.tips.result.ready'), t('detail.tips.result.download'), t('detail.tips.result.talk')],
    };
  }
  if (booking.status === 'completed' || booking.status === 'confirmed') {
    return { title: t('detail.tips.about.title'), items: [t('detail.tips.about.happened')] };
  }
  return {
    title: t('detail.tips.about.title'),
    items: [t('detail.tips.about.released'), t('detail.tips.about.rebook')],
  };
}

function detailItems(booking: PatientBooking, t: Translate): InfoItem[] {
  const { unit, notes, startsAt, endsAt } = booking;
  const items: InfoItem[] = [
    {
      key: 'when',
      icon: <LuClock />,
      label: t('detail.when'),
      boxed: false,
      value: formatLongDay(startsAt),
      hint: (
        <span className="tabular-nums">{`${formatTime(startsAt)} · ${formatDuration(startsAt, endsAt)}`}</span>
      ),
    },
    {
      key: 'unit',
      icon: <LuMapPin />,
      label: t('detail.where'),
      boxed: false,
      value: unit.name,
      hint: unit.address,
    },
    {
      key: 'phone',
      icon: <LuPhone />,
      label: t('detail.unitPhone'),
      boxed: false,
      value: <PhoneLink phone={unit.phone} />,
    },
  ];
  if (notes) {
    items.push({
      key: 'notes',
      icon: <LuFileText />,
      label: t('detail.notes'),
      boxed: false,
      value: <span className="font-normal whitespace-pre-line">{notes}</span>,
    });
  }
  return items;
}

export interface BookingDetailProps {
  booking: PatientBooking;
  titleId: string;
  onCancel: (booking: PatientBooking) => void;
  onRate?: (booking: PatientBooking) => void;
  onClose?: () => void;
  tips?: boolean;
  confirmation?: string | undefined;
}

const footerButton = 'h-[46px] flex-1 basis-32 rounded-[12px] text-[0.9375rem]';

export function BookingDetail({
  booking,
  titleId,
  onCancel,
  onRate,
  onClose,
  tips = false,
  confirmation,
}: BookingDetailProps) {
  const { t } = useTranslation(['bookings', 'common']);
  const leftId = useId();
  const tipsId = useId();
  const status = bookingStatus(booking, 'patient');
  const { title, kindLabel } = bookingTitle(booking);
  const [lead, detail] =
    booking.kind === 'exam' ? [kindLabel] : [booking.specialty?.name ?? t('kind.appointment'), kindLabel];
  const { actions, cancellation } = booking;
  const muted = isMuted(booking);
  const blocked = [
    actions.cancelBlockedReason && blockedNotes[actions.cancelBlockedReason],
    actions.rescheduleBlockedReason && rescheduleBlockedNotes[actions.rescheduleBlockedReason],
  ].filter((note): note is string => Boolean(note));
  const visited = booking.kind === 'appointment' && booking.status === 'completed';
  const instructions = useQuery({ ...instructionsQuery(booking.id), enabled: visited });
  const documents = useQuery({
    ...bookingDocumentsQuery(booking.id, 1),
    enabled: booking.kind === 'appointment' && hasStarted(booking.startsAt),
  });
  const summary = (
    <div className="flex flex-col gap-[18px]">
      <InfoList items={detailItems(booking, t)} />
      <Reveal value={cancellation} className="[--reveal-gap:--spacing(4.5)]">
        {(reason) => (
          <dl>
            <CancellationNote cancellation={reason} viewer="patient" />
          </dl>
        )}
      </Reveal>
      <Reveal value={blocked.length > 0 ? blocked : null} className="[--reveal-gap:--spacing(4.5)]">
        {(notes) => (
          <div className="flex flex-col gap-[18px]">
            {notes.map((note) => (
              <FormAlert key={note} tone="warning" role="note">
                {note}
              </FormAlert>
            ))}
          </div>
        )}
      </Reveal>
      <Reveal value={tips || null} className="[--reveal-gap:--spacing(4.5)]">
        {() => <Tips id={tipsId} {...tipsFor(booking, t)} />}
      </Reveal>
    </div>
  );
  const tabs: DetailTab<'summary' | 'visit' | 'documents'>[] = [
    { value: 'summary', label: t('detail.tabs.summary'), content: summary },
    {
      value: 'visit',
      label: t('detail.tabs.visit'),
      available: Boolean(instructions.data || booking.rating || (booking.canRate && onRate)),
      content: (
        <div className="flex flex-col gap-3">
          {visited && <DoctorInstructions appointmentId={booking.id} />}
          <RatingSummary booking={booking} onRate={onRate && (() => onRate(booking))} />
        </div>
      ),
    },
    {
      value: 'documents',
      label: t('detail.tabs.documents'),
      available: (documents.data?.total ?? 0) > 0,
      content: <PatientDocuments key={booking.id} bookingId={booking.id} />,
    },
  ];

  return (
    <article aria-labelledby={titleId} className="flex flex-col">
      <header className={cx(headerBar, 'py-3.5')}>
        <StatusChip tone={status.tone}>{status.label}</StatusChip>
        {booking.attendanceConfirmedAt && <AttendanceBadge confirmedAt={booking.attendanceConfirmedAt} />}
        <span className="flex-1" />
        {onClose && <CloseButton onClick={onClose} />}
      </header>
      <div data-cascade className="flex flex-col gap-[18px] px-4 pb-5 lg:px-5">
        <Reveal value={confirmation} className="[--reveal-gap:--spacing(4.5)]">
          {(message) => <BookedNote message={message} />}
        </Reveal>
        <div
          className={cx(
            'flex items-center gap-4',
            shownTabs(tabs).length < 2 && 'border-border border-b pb-[18px]',
          )}
        >
          <DateTile startsAt={booking.startsAt} size="lg" muted={muted} />
          <div className="flex min-w-0 flex-col">
            <h2
              id={titleId}
              className="text-text text-xl leading-tight font-bold tracking-[-0.02em] text-balance break-words"
            >
              {title}
            </h2>
            <p className="text-text-secondary mt-1 text-sm">
              {lead}
              {detail && <span className="text-text-muted"> · {detail}</span>}
            </p>
          </div>
        </div>
        <DetailTabs label={t('detail.sections')} tabs={tabs} resetKey={booking.id} />
      </div>
      <Reveal
        className={pinnedFooter}
        value={
          actions.canCancel ||
          actions.canReschedule ||
          actions.canConfirmAttendance ||
          booking.hasResult ||
          null
        }
      >
        {() => (
          <footer className={cx(footerBar, 'flex flex-wrap gap-x-2.5 gap-y-2 px-4 pt-[22px] pb-4 lg:px-5')}>
            {actions.canConfirmAttendance && (
              <ConfirmAttendanceButton booking={booking} className={cx(footerButton, 'basis-full')} />
            )}
            {actions.canCancel && (
              <Button
                variant="danger-soft-outline"
                onClick={() => onCancel(booking)}
                className={footerButton}
              >
                {t('common:actions.cancel')}
              </Button>
            )}
            {actions.canReschedule && (
              <ButtonLink
                to={rescheduleUrl(booking)}
                variant="role-outline"
                aria-describedby={leftId}
                className={footerButton}
              >
                <LuCalendar aria-hidden />
                {t('detail.reschedule')}
              </ButtonLink>
            )}
            {booking.hasResult && (
              <ButtonLink to={examResultUrl(booking.id)} className={footerButton}>
                <LuFileText aria-hidden />
                {t('detail.viewResult')}
              </ButtonLink>
            )}
            {actions.canReschedule && (
              <p id={leftId} className="text-text-muted mt-1.5 basis-full text-center text-xs">
                {reschedulesLeftText(actions.reschedulesLeft)}
              </p>
            )}
          </footer>
        )}
      </Reveal>
    </article>
  );
}

function BookedNote({ message }: { message: string }) {
  const { t } = useTranslation('bookings');
  const [title = message, ...rest] = message.split(/(?<=\.)\s+/);
  return (
    <div className="flex items-center gap-3.5">
      <SuccessCheck label={t('detail.done')} className="size-11" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className={cx('text-text text-[0.9375rem] font-semibold', stagger(1))}>
          {title.replace(/\.$/, '')}
        </p>
        {rest.length > 0 && (
          <p className={cx('text-text-secondary text-[0.8125rem]', stagger(2))}>{rest.join(' ')}</p>
        )}
      </div>
    </div>
  );
}

function Tips({ id, title, items }: { id: string; title: string; items: string[] }) {
  return (
    <SheetMore className="border-border flex flex-col gap-3 border-t pt-5">
      <p id={id} className={overline}>
        {title}
      </p>
      <ul aria-labelledby={id} className="text-text-secondary flex flex-col gap-3 text-sm leading-[1.45]">
        {items.map((tip) => (
          <li
            key={tip}
            className="before:bg-role flex gap-3 before:mt-2 before:size-1.5 before:shrink-0 before:rounded-full"
          >
            {tip}
          </li>
        ))}
      </ul>
    </SheetMore>
  );
}
