import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { LuFlaskConical, LuStethoscope } from 'react-icons/lu';
import { AttendanceBadge } from '@components/bookings/AttendanceBadge';
import { bookingStatus, bookingTitle } from '@components/bookings/booking-display';
import { ConfirmAttendanceButton } from '@components/bookings/ConfirmAttendanceButton';
import { NextCard } from '@components/bookings/NextCard';
import { PageTitle } from '@components/layout/PageTitle';
import { HomeNotice } from '@components/notifications/LastNotification';
import { QuickActions, stagger, StatusChip, type QuickAction } from '@components/ui';
import { areas, bookingUrl, PATIENT_BOOKINGS_PATH } from '@constants/areas';
import type { PatientBooking } from '@lib/api/models';
import { cx } from '@lib/cx';
import { formatShortDay, formatTime } from '@lib/date';
import { PendingRatings } from '@features/visit-ratings';
import { HealthSummary } from './HealthSummary';
import { LaterBookings } from './LaterBookings';
import { PendingCare } from './PendingCare';
import { nextConfirmedQuery, patientHomeQuery, pendingBookingsQuery } from './patient-home-api';
import { RecentResults } from './RecentResults';

const PATIENT = areas.patient.base;

const quickActions = (t: TFunction<'patientHome'>): readonly QuickAction[] => [
  {
    to: `${PATIENT}/consultas/nova`,
    title: t('actions.book.title'),
    hint: t('actions.book.hint'),
    icon: LuStethoscope,
    primary: true,
  },
  {
    to: `${PATIENT}/exames/novo`,
    title: t('actions.exam.title'),
    hint: t('actions.exam.hint'),
    icon: LuFlaskConical,
  },
];

const emptyNext = (t: TFunction<'patientHome'>, pending: number) => ({
  title: t('emptyNext.title'),
  ...(pending === 0
    ? { text: t('emptyNext.bookText') }
    : {
        text: t('emptyNext.pendingText'),
        action: {
          to: PATIENT_BOOKINGS_PATH,
          label: t('emptyNext.pending', { count: pending }),
        },
      }),
});

function nextItem(booking: PatientBooking) {
  const status = bookingStatus(booking, 'patient');
  const { title, kindLabel } = bookingTitle(booking);
  return {
    to: bookingUrl(booking.id),
    startsAt: booking.startsAt,
    when: `${formatShortDay(booking.startsAt)} · ${formatTime(booking.startsAt)}`,
    detail: `${title} · ${kindLabel}`,
    tag: (
      <span className="flex flex-wrap items-center gap-1.5">
        <StatusChip tone={status.tone}>{status.label}</StatusChip>
        {booking.attendanceConfirmedAt && <AttendanceBadge confirmedAt={booking.attendanceConfirmedAt} />}
      </span>
    ),
    ...(booking.actions.canConfirmAttendance && {
      action: <ConfirmAttendanceButton booking={booking} variant="secondary" className="flex-1" />,
    }),
  };
}

export function PatientHomePage() {
  const { t } = useTranslation('patientHome');
  const query = useQuery(patientHomeQuery);
  const upcoming = query.data?.upcoming ?? [];
  const partial = query.data !== undefined && query.data.counts.upcoming > upcoming.length;
  const shownNext = upcoming.find((booking) => booking.status === 'confirmed');
  const shownPending = upcoming.filter((booking) => booking.status === 'pending').length;
  const confirmed = useQuery({ ...nextConfirmedQuery, enabled: partial && !shownNext });
  const next = shownNext ?? confirmed.data?.items[0];
  const pending = useQuery({ ...pendingBookingsQuery, enabled: partial && confirmed.isSuccess && !next });
  const later = upcoming.filter((booking) => booking.id !== next?.id);
  const pendingCount = partial ? (pending.data?.total ?? 0) : shownPending;
  const nextQuery =
    [confirmed, pending].find((extra) => extra.isEnabled && (extra.isLoading || extra.isError)) ?? query;
  const notification = query.data?.lastNotification;

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <PageTitle className="sr-only">{t('title')}</PageTitle>
      <HomeNotice notification={notification} pending={query.isPending} role="patient" />
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-4 lg:gap-5 @min-[880px]:grid-cols-[minmax(0,1fr)_360px] @min-[880px]:items-stretch">
          <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
            <div className={stagger(0)}>
              <NextCard
                label={t('nextLabel')}
                query={nextQuery}
                next={next && nextItem(next)}
                empty={emptyNext(t, pendingCount)}
              />
            </div>
            <PendingRatings items={query.data?.pendingRatings} />
            <div className={stagger(1)}>
              <QuickActions label={t('quickLabel')} actions={quickActions(t)} />
            </div>
            <PendingCare className="[--reveal-gap:--spacing(4)] lg:[--reveal-gap:--spacing(5)]" />
            <div className={stagger(2)}>
              <LaterBookings items={query.data ? later : undefined} pending={query.isPending} />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
            <div className={stagger(3)}>
              <HealthSummary metrics={query.data?.metrics} />
            </div>
            <div className={cx(stagger(4), 'flex flex-1 flex-col *:flex-1')}>
              <RecentResults />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
