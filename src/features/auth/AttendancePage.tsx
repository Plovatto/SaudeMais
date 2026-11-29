import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCalendarX, LuClock, LuLink2Off, LuMapPin, LuUserCheck } from 'react-icons/lu';
import { CancelBookingDialog } from '@components/bookings/CancelBookingDialog';
import { DateTile } from '@components/bookings/DateTile';
import {
  Button,
  FormAlert,
  IconSlot,
  InfoList,
  Spinner,
  SuccessCheck,
  Swap,
  stagger,
  useToast,
} from '@components/ui';
import { softTones } from '@components/ui/styles';
import { ApiError } from '@lib/api/api-error';
import type { ResponseOf } from '@lib/api/api-fetch';
import { cx } from '@lib/cx';
import { formatDateTime, formatDuration, formatLongDay, formatTime } from '@lib/date';
import { errorMessage } from '@lib/messages/errors';
import { cancelAttendance, confirmAttendance, previewAttendance } from './auth-api';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthScreen } from './AuthScreen';
import { tokenOf, useHashParams } from './useHashToken';

type AttendancePreview = ResponseOf<'/api/attendance/preview', 'post'>;

type Status =
  | { kind: 'loading' }
  | { kind: 'ready' | 'confirmed' | 'cancelled'; booking: AttendancePreview }
  | { kind: 'expired' | 'invalid' }
  | { kind: 'failed'; message: string };

const EXPIRED = 'ATTENDANCE_LINK_EXPIRED';
const INVALID = new Set(['INVALID_ATTENDANCE_TOKEN', 'VALIDATION_ERROR']);

const settled = (booking: AttendancePreview): Status => ({
  kind: booking.attendanceConfirmedAt ? 'confirmed' : 'ready',
  booking,
});

function failure(error: unknown): Status {
  if (error instanceof ApiError && error.code === EXPIRED) return { kind: 'expired' };
  if (error instanceof ApiError && INVALID.has(error.code)) return { kind: 'invalid' };
  return { kind: 'failed', message: errorMessage(error) };
}

const isLinkGone = (error: unknown) =>
  error instanceof ApiError && (error.code === EXPIRED || INVALID.has(error.code));

function BookingSummary({ booking, muted = false }: { booking: AttendancePreview; muted?: boolean }) {
  const { t } = useTranslation('attendance');
  const { doctor, examType, unit, startsAt, endsAt } = booking;
  return (
    <section
      aria-label={t('page.summary')}
      data-clarity-mask="true"
      className={cx(
        stagger(0, 'enter'),
        'border-border bg-surface-muted rounded-card flex flex-col gap-4 border p-4',
        muted && 'opacity-70',
      )}
    >
      <div className="border-border flex items-center gap-3.5 border-b pb-4">
        <DateTile startsAt={startsAt} size="lg" muted={muted} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-text-muted text-xs font-semibold tracking-[0.06em] uppercase">
            {t(doctor ? 'page.appointment' : 'page.exam')}
          </p>
          <p className="text-text text-[1.0625rem] leading-tight font-bold tracking-[-0.015em] break-words">
            {doctor?.fullName ?? examType?.name}
          </p>
          {doctor && <p className="text-text-secondary text-sm">{doctor.specialty}</p>}
        </div>
      </div>
      <InfoList
        items={[
          {
            key: 'when',
            icon: <LuClock />,
            label: t('page.when'),
            boxed: false,
            value: formatLongDay(startsAt),
            hint: (
              <span className="tabular-nums">{`${formatTime(startsAt)} · ${formatDuration(startsAt, endsAt)}`}</span>
            ),
          },
          {
            key: 'where',
            icon: <LuMapPin />,
            label: t('page.where'),
            boxed: false,
            value: unit.name,
            hint: unit.address,
          },
        ]}
      />
    </section>
  );
}

const outcomeIcon = 'motion-safe:animate-pop size-11 justify-center rounded-full text-xl';

function Outcome({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className={cx(stagger(1, 'enter'), 'flex items-center gap-3.5')}>
      {icon}
      <p className="text-text-secondary text-sm">{children}</p>
    </div>
  );
}

export function AttendancePage() {
  const { t } = useTranslation(['attendance', 'common']);
  const hashParams = useHashParams();
  const token = tokenOf(hashParams);
  const wantsCancel = hashParams.get('action') === 'cancel';
  const { show } = useToast();
  const [status, setStatus] = useState<Status>(token ? { kind: 'loading' } : { kind: 'invalid' });
  const [confirming, setConfirming] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const started = useRef(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const booking = await previewAttendance(token);
      setStatus(settled(booking));
      if (wantsCancel) setCancelOpen(true);
    } catch (error) {
      setStatus(failure(error));
    }
  }, [token, wantsCancel]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void load();
  }, [load]);

  const confirm = async () => {
    if (!token) return;
    setConfirming(true);
    try {
      setStatus(settled(await confirmAttendance(token)));
    } catch (error) {
      if (isLinkGone(error)) setStatus(failure(error));
      else show({ message: errorMessage(error), tone: 'danger' });
    } finally {
      setConfirming(false);
    }
  };

  const cancel = async (_id: string, _startsAt: string, reason: string) => {
    if (!token || !('booking' in status)) return;
    try {
      await cancelAttendance(token, reason);
      setStatus({ kind: 'cancelled', booking: status.booking });
    } catch (error) {
      if (isLinkGone(error)) setStatus(failure(error));
      throw error;
    }
  };

  const retry = () => {
    setStatus({ kind: 'loading' });
    void load();
  };

  const booking = 'booking' in status ? status.booking : null;
  const cancellable = status.kind === 'ready' || status.kind === 'confirmed';

  return (
    <AuthScreen
      art="attendance"
      title={t(`page.titles.${status.kind}`)}
      subtitle={t(`page.subtitles.${status.kind}`)}
      footer={<AuthFooterLink question={t('page.seeBookings')} label={t('page.signIn')} to="/login" />}
    >
      <Swap state={status.kind}>
        <div className="flex flex-col gap-5">
          {status.kind === 'loading' && (
            <div role="status" className="text-text-secondary flex items-center gap-3 text-sm">
              <Spinner className="text-role-text size-5" />
              {t('page.loading')}
            </div>
          )}
          {booking && <BookingSummary booking={booking} muted={status.kind === 'cancelled'} />}
          {status.kind === 'confirmed' && booking?.attendanceConfirmedAt && (
            <Outcome icon={<SuccessCheck label={t('badge.label')} className="size-11" />}>
              {t('page.confirmedAt', { when: formatDateTime(booking.attendanceConfirmedAt) })}
            </Outcome>
          )}
          {status.kind === 'cancelled' && (
            <Outcome
              icon={
                <IconSlot className={cx(softTones.danger, outcomeIcon)}>
                  <LuCalendarX />
                </IconSlot>
              }
            >
              {t('page.cancelled')}
            </Outcome>
          )}
          {cancellable && (
            <div className={cx(stagger(2, 'enter'), 'flex flex-col gap-2.5')}>
              {status.kind === 'ready' && (
                <Button
                  size="lg"
                  fullWidth
                  swap
                  icon={<LuUserCheck />}
                  loading={confirming}
                  onClick={() => void confirm()}
                >
                  {t('confirm.action')}
                </Button>
              )}
              <Button
                ref={cancelButton}
                size="lg"
                fullWidth
                variant="danger-soft-outline"
                disabled={confirming}
                onClick={() => setCancelOpen(true)}
              >
                {t('page.cantGo')}
              </Button>
            </div>
          )}
          {(status.kind === 'expired' || status.kind === 'invalid') && (
            <Outcome
              icon={
                <IconSlot className={cx(softTones.warning, outcomeIcon)}>
                  {status.kind === 'expired' ? <LuCalendarX /> : <LuLink2Off />}
                </IconSlot>
              }
            >
              {t(`page.hints.${status.kind}`)}
            </Outcome>
          )}
          {status.kind === 'failed' && (
            <>
              <FormAlert>{status.message}</FormAlert>
              <Button size="lg" fullWidth onClick={retry}>
                {t('common:actions.retry')}
              </Button>
            </>
          )}
        </div>
      </Swap>
      <CancelBookingDialog
        target={
          cancelOpen && cancellable && booking ? { id: 'attendance', startsAt: booking.startsAt } : null
        }
        title={t('page.cancelTitle')}
        summary={t('page.cancelSummary')}
        reason="optional"
        cancel={cancel}
        warning={
          booking?.lateCancellation && (
            <FormAlert tone="warning" role="note">
              {t('page.late')}
            </FormAlert>
          )
        }
        success={t('page.cancelled')}
        refresh={() => Promise.resolve()}
        onClose={() => setCancelOpen(false)}
        fallbackFocus={cancelButton}
      />
    </AuthScreen>
  );
}
