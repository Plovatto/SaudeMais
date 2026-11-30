import { useTranslation } from 'react-i18next';
import { LuCircleX, LuClock, LuDoorOpen, LuFileText, LuHistory, LuMapPin, LuPhone } from 'react-icons/lu';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { CancellationNote, Note, PhoneLink } from '@components/bookings/BookingDetails';
import { bookingStatus, hasStarted } from '@components/bookings/booking-display';
import { DateTile } from '@components/bookings/DateTile';
import { Button, ButtonLink, InfoList, Morph, Reveal, StatusChip } from '@components/ui';
import { footerBar } from '@components/ui/styles';
import { chartLink, patientMorph, resultsLink } from '@constants/patient-results';
import { visitTypeLabels } from '@constants/visit-types';
import { useNow } from '@hooks/useNow';
import type { DoctorAppointment } from '@lib/api/models';
import { cx } from '@lib/cx';
import { formatDuration, formatLongDay, formatTime } from '@lib/date';
import { availableActions } from './appointment-actions';
import { visitTiming } from './visit-progress';
import { ActionTarget, DecisionButton, type DecisionState } from './DecisionButton';

export interface AppointmentActionsProps extends DecisionState {
  appointment: DoctorAppointment;
  onCancel: (appointment: DoctorAppointment) => void;
  footer?: boolean;
  morphFrom?: string;
}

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
      {appointment.attendanceConfirmedAt && !appointment.arrivedAt && (
        <AttendanceBadge confirmedAt={appointment.attendanceConfirmedAt} />
      )}
    </span>
  );
}

interface AppointmentHeadingProps {
  appointment: DoctorAppointment;
  titleId?: string;
  withStatus?: boolean;
  morphFrom?: string;
}

export function AppointmentHeading({
  appointment,
  titleId,
  withStatus = true,
  morphFrom,
}: AppointmentHeadingProps) {
  const Title = titleId ? 'h2' : 'p';
  return (
    <div className="border-border flex items-center gap-4 border-b pb-[18px]">
      <DateTile startsAt={appointment.startsAt} size="lg" muted={hasStarted(appointment.startsAt)} />
      <div className="flex min-w-0 flex-col items-start">
        {withStatus && <AppointmentStatus appointment={appointment} className="mb-2" />}
        <Morph name={morphFrom && patientMorph(morphFrom, appointment.id)}>
          <Title
            id={titleId}
            className="text-text text-xl leading-tight font-bold tracking-[-0.02em] text-balance break-words"
          >
            {appointment.patient.fullName}
          </Title>
        </Morph>
        <p className="text-text-secondary mt-1 text-sm">{visitTypeLabels[appointment.visitType]}</p>
      </div>
    </div>
  );
}

export function AppointmentInfo({ appointment }: { appointment: DoctorAppointment }) {
  const { t } = useTranslation(['doctorAgenda', 'common']);
  const { patient, unit, notes, cancellation, startsAt, endsAt, arrivedAt, startedAt } = appointment;
  const timing = visitTiming(appointment, useNow());
  return (
    <>
      <InfoList
        items={[
          ...(arrivedAt
            ? [
                {
                  key: 'visit',
                  icon: <LuDoorOpen />,
                  label: t('visit.arrivedAt'),
                  boxed: false,
                  value: <span className="tabular-nums">{formatTime(arrivedAt)}</span>,
                  hint: startedAt
                    ? `${t('visit.startedAt')} ${formatTime(startedAt)}${timing ? ` · ${timing}` : ''}`
                    : timing,
                },
              ]
            : []),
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
      <Reveal value={notes || cancellation ? appointment : null} className="[--reveal-gap:18px]">
        {() => (
          <dl className="flex flex-col gap-3 text-sm">
            {notes && <Note label={t('detail.notes')}>{notes}</Note>}
            {cancellation && <CancellationNote cancellation={cancellation} viewer="doctor" />}
          </dl>
        )}
      </Reveal>
    </>
  );
}

export function AppointmentActions({
  appointment,
  onCancel,
  footer = false,
  morphFrom,
  ...state
}: AppointmentActionsProps) {
  const { t } = useTranslation(['doctorAgenda', 'patientChart']);
  const { actions, patient } = appointment;
  const { decisions, reviewable, chartable, any } = availableActions(appointment);
  const morph = morphFrom && patientMorph(morphFrom, appointment.id);

  const Wrapper = footer ? 'footer' : 'div';
  return (
    <Reveal value={any ? appointment : null} className="[--reveal-gap:18px]">
      {() => (
        <Wrapper
          className={cx(
            'flex flex-wrap gap-3 *:min-w-fit *:flex-1',
            footer && cx(footerBar, 'px-4 py-4 lg:px-5'),
          )}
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
        </Wrapper>
      )}
    </Reveal>
  );
}
