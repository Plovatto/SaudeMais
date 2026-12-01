import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LuCalendarDays,
  LuClock,
  LuFileCheck2,
  LuFileText,
  LuLock,
  LuMapPin,
  LuStethoscope,
} from 'react-icons/lu';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { bookingStatus } from '@components/bookings/booking-display';
import { CancellationNote } from '@components/bookings/BookingDetails';
import { DateTile } from '@components/bookings/DateTile';
import { ButtonLink, CloseButton, IconSlot, InfoList, StatusChip } from '@components/ui';
import { footerBar, headerBar, pinnedFooter } from '@components/ui/styles';
import { doctorAgendaVisitUrl, isOnAgendaDays, ON_AGENDA } from '@constants/doctor-agenda';
import { useToday } from '@hooks/useToday';
import { chartResultsUrl } from '@constants/patient-results';
import { cx } from '@lib/cx';
import { formatCivilDate, formatLongDay, formatTime } from '@lib/date';
import type { Encounter, EncounterOf } from './chart-api';
import { encounterTitle, hasRecords } from './encounter-details';
import { EncounterDetails } from './EncounterDetails';

function AppointmentBody({ encounter }: { encounter: EncounterOf<'appointment'> }) {
  const { t } = useTranslation('encounters');
  const { cancellation, restricted } = encounter;
  const records = hasRecords(encounter);
  return (
    <>
      {cancellation && (
        <dl className="text-sm">
          <CancellationNote cancellation={cancellation} viewer="doctor" />
        </dl>
      )}
      {restricted && (
        <p className="text-text-secondary flex items-start gap-2 text-sm">
          <IconSlot className="text-text-muted mt-0.5">
            <LuLock />
          </IconSlot>
          {t('details.restricted')}
        </p>
      )}
      {records ? (
        <EncounterDetails encounter={encounter} />
      ) : (
        !restricted && !cancellation && <p className="text-text-muted text-sm">{t('detail.noRecords')}</p>
      )}
    </>
  );
}

function useFacts(encounter: Encounter) {
  const { t } = useTranslation(['encounters', 'common']);
  const when = {
    key: 'when',
    icon: <LuClock />,
    label: t('detail.when'),
    boxed: false,
    value: formatLongDay(encounter.at),
    hint: <span className="tabular-nums">{formatTime(encounter.at)}</span>,
  };
  if (encounter.kind === 'appointment')
    return [
      when,
      {
        key: 'doctor',
        icon: <LuStethoscope />,
        label: t('detail.doctor'),
        boxed: false,
        value: encounter.own ? t('card.withYou') : encounter.doctor.fullName,
      },
    ];
  const { unit, result } = encounter;
  return [
    when,
    { key: 'unit', icon: <LuMapPin />, label: t('common:fields.unit'), boxed: false, value: unit.name },
    ...(result
      ? [
          {
            key: 'result',
            icon: <LuFileCheck2 />,
            label: t('card.badges.result'),
            boxed: false,
            value: t('exams.resultOn', { date: formatCivilDate(result.receivedAt) }),
            ...(result.amended && { hint: t('exams.amended', { version: result.version }) }),
          },
        ]
      : []),
  ];
}

function useDestination(patientId: string, encounter: Encounter) {
  const { t } = useTranslation('encounters');
  const today = useToday();
  if (encounter.kind === 'exam')
    return encounter.result
      ? { to: chartResultsUrl(patientId), icon: <LuFileText aria-hidden />, label: t('exams.seeResults') }
      : null;
  return encounter.own &&
    encounter.status !== 'expired' &&
    ON_AGENDA.has(encounter.status) &&
    isOnAgendaDays(encounter.at, today)
    ? {
        to: doctorAgendaVisitUrl(encounter.at, encounter.id),
        icon: <LuCalendarDays aria-hidden />,
        label: t('detail.openAgenda'),
      }
    : null;
}

interface EncounterDetailProps {
  patientId: string;
  encounter: Encounter;
  onClose?: () => void;
}

export function EncounterDetail({ patientId, encounter, onClose }: EncounterDetailProps) {
  const { t } = useTranslation('encounters');
  const titleId = useId();
  const status = bookingStatus({ status: encounter.status, startsAt: encounter.at }, 'doctor');
  const facts = useFacts(encounter);
  const destination = useDestination(patientId, encounter);
  return (
    <article aria-labelledby={titleId} className="flex flex-col">
      <header className={cx(headerBar, 'py-3.5')}>
        <span className="flex flex-wrap items-center gap-1.5">
          <StatusChip tone={status.tone} icon={status.icon}>
            {status.label}
          </StatusChip>
          {encounter.kind === 'appointment' && encounter.attendanceConfirmedAt && (
            <AttendanceBadge confirmedAt={encounter.attendanceConfirmedAt} />
          )}
        </span>
        <span className="flex-1" />
        {onClose && <CloseButton onClick={onClose} />}
      </header>
      <div className="flex flex-col gap-[18px] px-4 pb-5 lg:px-5">
        <div className="border-border flex items-center gap-4 border-b pb-[18px]">
          <DateTile startsAt={encounter.at} size="lg" muted={encounter.status === 'cancelled'} />
          <div className="flex min-w-0 flex-col">
            <h2
              id={titleId}
              className="text-text text-xl leading-tight font-bold tracking-[-0.02em] text-balance break-words"
            >
              {encounterTitle(encounter)}
            </h2>
            <p className="text-text-secondary mt-1 text-sm">{t(`card.${encounter.kind}`)}</p>
          </div>
        </div>
        <InfoList items={facts} />
        {encounter.kind === 'appointment' && <AppointmentBody encounter={encounter} />}
      </div>
      {destination && (
        <div className={pinnedFooter}>
          <footer className={cx(footerBar, 'flex px-4 py-4 *:flex-1 lg:px-5')}>
            <ButtonLink to={destination.to}>
              {destination.icon}
              {destination.label}
            </ButtonLink>
          </footer>
        </div>
      )}
    </article>
  );
}
