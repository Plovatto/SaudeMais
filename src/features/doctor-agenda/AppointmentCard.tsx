import { useTranslation } from 'react-i18next';
import {
  LuCircleX,
  LuClock,
  LuFileText,
  LuHistory,
  LuMapPin,
  LuMessageSquareText,
  LuPhone,
} from 'react-icons/lu';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { CancellationNote, PhoneLink } from '@components/bookings/BookingDetails';
import { bookingStatus, hasStarted } from '@components/bookings/booking-display';
import { DateTile } from '@components/bookings/DateTile';
import { DetailSection } from '@components/bookings/DetailSection';
import { Button, ButtonLink, InfoList, Morph, Reveal, StatusChip } from '@components/ui';
import { footerBar, pinnedFooter, quote } from '@components/ui/styles';
import { chartLink, patientMorph, resultsLink } from '@constants/patient-results';
import { visitTypeLabels } from '@constants/visit-types';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';
import { formatDuration, formatLongDay, formatTime } from '@lib/date';
import { availableActions } from './appointment-actions';
import { ActionTarget, DecisionButton, type DecisionState } from './DecisionButton';

export interface AppointmentActionsProps extends DecisionState {
  appointment: DoctorAppointment;
  onCancel: (appointment: DoctorAppointment) => void;
}

const MORPH_SOURCE = 'detail';

export function AppointmentStatus({
  appointment,
  className,
}: {
  appointment: DoctorAppointment;
  className?: string;
}) {
  const status = bookingStatus(appointment, 'doctor');
  return (
    <span className={cx('flex flex-wrap items-center gap-1.5', className)}>
      <StatusChip tone={status.tone} icon={status.icon}>
        {status.label}
      </StatusChip>
      {appointment.attendanceConfirmedAt && (
        <AttendanceBadge confirmedAt={appointment.attendanceConfirmedAt} />
      )}
    </span>
  );
}

interface AppointmentHeadingProps {
  appointment: DoctorAppointment;
  titleId: string;
  divided?: boolean;
}

export function AppointmentHeading({ appointment, titleId, divided = true }: AppointmentHeadingProps) {
  return (
    <div className={cx('flex items-center gap-4', divided && 'border-border border-b pb-[18px]')}>
      <DateTile startsAt={appointment.startsAt} size="lg" muted={hasStarted(appointment.startsAt)} />
      <div className="flex min-w-0 flex-col items-start">
        <Morph name={patientMorph(MORPH_SOURCE, appointment.id)}>
          <h2
            id={titleId}
            className="text-text text-xl leading-tight font-bold tracking-[-0.02em] text-balance break-words"
          >
            {appointment.patient.fullName}
          </h2>
        </Morph>
        <p className="text-text-secondary mt-1 text-sm">{visitTypeLabels[appointment.visitType]}</p>
      </div>
    </div>
  );
}

export function AppointmentInfo({ appointment }: { appointment: DoctorAppointment }) {
  const { t } = useTranslation(['doctorAgenda', 'common']);
  const { patient, unit, notes, cancellation, startsAt, endsAt } = appointment;
  return (
    <>
      <InfoList
        items={[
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
            key: 'phone',
            icon: <LuPhone />,
            label: t('detail.phone'),
            boxed: false,
            value: patient.phone ? (
              <PhoneLink phone={patient.phone} />
            ) : (
              <span className="text-text-muted font-normal">{t('detail.noPhone')}</span>
            ),
          },
          {
            key: 'unit',
            icon: <LuMapPin />,
            label: t('common:fields.unit'),
            boxed: false,
            value: unit.name,
            hint: unit.address,
          },
        ]}
      />
      <Reveal value={notes || null} className="[--reveal-gap:18px]">
        {(text) => (
          <DetailSection icon={<LuMessageSquareText />} title={t('detail.notes')}>
            <p className={quote}>{text}</p>
          </DetailSection>
        )}
      </Reveal>
      <Reveal value={cancellation} className="[--reveal-gap:18px]">
        {(reason) => (
          <dl className="text-sm">
            <CancellationNote cancellation={reason} viewer="doctor" />
          </dl>
        )}
      </Reveal>
    </>
  );
}

export function AppointmentActions({ appointment, onCancel, ...state }: AppointmentActionsProps) {
  const { t } = useTranslation(['doctorAgenda', 'patientChart']);
  const { actions, patient } = appointment;
  const { decisions, reviewable, chartable, any } = availableActions(appointment);
  const morph = patientMorph(MORPH_SOURCE, appointment.id);

  return (
    <Reveal value={any ? appointment : null} className={cx('[--reveal-gap:18px]', pinnedFooter)}>
      {() => (
        <footer
          className={cx('flex flex-wrap gap-3 px-4 py-4 *:min-w-fit *:flex-1 *:basis-36 lg:px-5', footerBar)}
        >
          {decisions.map((decision) => (
            <DecisionButton key={decision.flag} decision={decision} appointment={appointment} {...state} />
          ))}
          {actions.canCancel && (
            <Button variant="danger-outline" icon={<LuCircleX />} onClick={() => onCancel(appointment)}>
              {appointment.status === 'pending' ? t('detail.decline') : t('detail.cancel')}
              <ActionTarget appointment={appointment} />
            </Button>
          )}
          {chartable && (
            <ButtonLink {...chartLink(patient, morph)} variant="secondary">
              <LuHistory aria-hidden />
              {t('patientChart:link')}
              <ActionTarget appointment={appointment} />
            </ButtonLink>
          )}
          {reviewable && (
            <ButtonLink {...resultsLink(patient, morph)} variant="secondary">
              <LuFileText aria-hidden />
              {t('detail.results')}
              <ActionTarget appointment={appointment} />
            </ButtonLink>
          )}
        </footer>
      )}
    </Reveal>
  );
}
