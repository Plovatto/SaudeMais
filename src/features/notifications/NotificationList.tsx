import type { UseQueryResult } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import {
  LuBell,
  LuBellOff,
  LuCalendarClock,
  LuCalendarHeart,
  LuCalendarPlus,
  LuCheck,
  LuClock,
  LuFileHeart,
  LuFileText,
  LuFlaskConical,
  LuUserPlus,
  LuX,
} from 'react-icons/lu';
import { Link } from 'react-router';
import { AnimatedList, EmptyState, QueryError, Skeleton, Swap } from '@components/ui';
import type { Role } from '@constants/areas';
import type { UserNotification } from '@lib/api/models';
import { useMarkNotificationRead, type NotificationPage } from '@lib/api/notifications-api';
import { usePresence } from '@hooks/usePresence';
import { cx } from '@lib/cx';
import { MOTION_MS } from '@lib/motion';
import { groupHeader, sectionPad, softTones, type SoftTone } from '@components/ui/styles';
import { civilDateInSaoPaulo, formatDateTime, formatSince, todayInSaoPaulo } from '@lib/date';
import { notificationTarget, notificationText } from '@lib/messages/notifications';

interface Visual {
  icon: IconType;
  tone: SoftTone;
}

const cancelled: Visual = { icon: LuX, tone: 'danger' };

const visuals: Record<UserNotification['type'], Visual> = {
  appointment_requested: { icon: LuCalendarPlus, tone: 'warning' },
  appointment_rescheduled: { icon: LuCalendarClock, tone: 'warning' },
  appointment_cancelled_by_patient: cancelled,
  appointment_confirmed: { icon: LuCheck, tone: 'success' },
  appointment_cancelled: cancelled,
  appointment_expired: { icon: LuClock, tone: 'warning' },
  exam_result_available: { icon: LuFileText, tone: 'accent' },
  user_registered: { icon: LuUserPlus, tone: 'accent' },
  document_issued: { icon: LuFileHeart, tone: 'success' },
  exam_requested: { icon: LuFlaskConical, tone: 'info' },
  follow_up_suggested: { icon: LuCalendarHeart, tone: 'info' },
};

const fallbackVisual: Visual = { icon: LuBell, tone: 'info' };

type NotificationVariant = 'page' | 'popover';

const looks = {
  page: {
    group: 'border-border border-t first:border-t-0',
    day: cx(groupHeader, 'text-text-muted text-xs font-semibold'),
    list: 'divide-border divide-y',
    row: 'can-hover:bg-surface-muted items-start gap-3.5 px-4 py-4 lg:px-5',
    read: '',
    unread: '',
    icon: 'size-10 rounded-[11px] [&_svg]:size-[18px]',
    badge: 'ring-surface size-[11px]',
    body: 'flex flex-col gap-0.5',
    title: 'text-sm',
    text: 'text-[0.8125rem]',
    time: 'mt-1 text-xs',
  },
  popover: {
    group: '',
    day: 'text-text-muted px-4 pt-2 pb-0.5 text-[0.65625rem] font-semibold tracking-[0.06em] uppercase',
    list: 'flex flex-col gap-0.5',
    row: 'mx-1.5 items-center gap-2.5 rounded-[10px] py-2 ps-3 pe-2.5',
    read: 'can-hover:bg-surface-muted',
    unread: 'bg-role-soft/55 can-hover:bg-role-soft',
    icon: 'size-7 rounded-full [&_svg]:size-3.5',
    badge: 'size-[9px] ring-[color-mix(in_oklab,var(--role-soft)_55%,var(--surface))]',
    body: 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-0.5',
    title: 'text-[0.8125rem]',
    text: 'col-span-full line-clamp-2 text-xs leading-[1.45]',
    time: 'col-start-2 row-start-1 mt-px text-[0.6875rem]',
  },
};

const DOT_STAGGER_MS = 20;
const DOT_STAGGER_MAX = 5;

function UnreadDot({ unread, index, className }: { unread: boolean; index: number; className: string }) {
  const delay = Math.max(0, Math.min(index, DOT_STAGGER_MAX)) * DOT_STAGGER_MS;
  const { mounted, leaving } = usePresence(unread, MOTION_MS.baseExit + delay);
  if (!mounted) return null;
  return (
    <span
      style={leaving ? { animationDelay: `${delay}ms` } : undefined}
      className={cx(
        'bg-role-strong absolute -end-0.5 -top-0.5 rounded-full ring-[2.5px]',
        leaving && 'motion-safe:animate-fade-away',
        className,
      )}
    />
  );
}

interface ItemProps {
  notification: UserNotification;
  role: Role;
  variant: NotificationVariant;
  index: number;
}

function NotificationItem({ notification, role, variant, index }: ItemProps) {
  const { t } = useTranslation('notificationsPage');
  const markRead = useMarkNotificationRead();
  const { title, body } = notificationText(notification);
  const { icon: Icon, tone } = visuals[notification.type] ?? fallbackVisual;
  const unread = notification.readAt === null;
  const look = looks[variant];
  return (
    <Link
      to={notificationTarget(notification, role)}
      onClick={() => markRead(notification)}
      className={cx(
        'flex min-h-11 min-w-0 transition-colors duration-(--duration-base)',
        look.row,
        unread ? look.unread : look.read,
      )}
    >
      <span
        aria-hidden
        className={cx(
          'relative grid shrink-0 place-items-center',
          look.icon,
          softTones[tone],
          variant === 'popover' && !unread && 'opacity-80 saturate-[0.4]',
        )}
      >
        <Icon />
        <UnreadDot unread={unread} index={index} className={look.badge} />
      </span>
      <span className={cx('min-w-0 flex-1', look.body)}>
        <span
          className={cx(
            'leading-[1.35]',
            look.title,
            unread ? 'text-text font-[650]' : 'text-text-secondary font-medium',
          )}
        >
          {title}
          {unread && <span className="sr-only">{t('unreadFlag')}</span>}
        </span>
        <span className={cx('text-text-secondary break-words', look.text)}>{body}</span>
        <time
          dateTime={notification.createdAt}
          title={formatDateTime(notification.createdAt)}
          className={cx(
            'block whitespace-nowrap',
            unread ? 'text-text-secondary' : 'text-text-muted',
            look.time,
          )}
        >
          {formatSince(notification.createdAt)}
        </time>
      </span>
    </Link>
  );
}

type Day = 'today' | 'earlier';

interface Group {
  day: Day;
  items: UserNotification[];
}

function groupByRecency(items: UserNotification[], perGroup: number): Group[] {
  const today = todayInSaoPaulo();
  const isToday = (item: UserNotification) => civilDateInSaoPaulo(new Date(item.createdAt)) === today;
  const groups: Group[] = [
    { day: 'today', items: items.filter(isToday) },
    { day: 'earlier', items: items.filter((item) => !isToday(item)) },
  ];
  return groups
    .map((group) => ({ ...group, items: group.items.slice(0, perGroup) }))
    .filter((group) => group.items.length > 0);
}

interface GroupProps {
  group: Group;
  role: Role;
  variant: NotificationVariant;
}

function NotificationGroup({ group, role, variant }: GroupProps) {
  const { t } = useTranslation('notificationsPage');
  const dayId = useId();
  const look = looks[variant];
  const Heading = variant === 'page' ? 'h2' : 'h3';
  return (
    <div className={look.group}>
      <Heading id={dayId} className={look.day}>
        {t(`list.${group.day}`)}
      </Heading>
      <AnimatedList
        aria-labelledby={dayId}
        className={look.list}
        items={group.items}
        getKey={(notification) => String(notification.id)}
        renderItem={(notification) => (
          <NotificationItem
            notification={notification}
            role={role}
            variant={variant}
            index={group.items.indexOf(notification)}
          />
        )}
      />
    </div>
  );
}

export interface NotificationListProps {
  query: UseQueryResult<NotificationPage>;
  role: Role;
  variant: NotificationVariant;
  placeholders: number;
  perGroup?: number;
}

export function NotificationList({
  query,
  role,
  variant,
  placeholders,
  perGroup = Number.POSITIVE_INFINITY,
}: NotificationListProps) {
  const { t } = useTranslation('notificationsPage');
  const padding = variant === 'page' ? sectionPad : 'px-4 py-3';
  const state = query.isPending
    ? 'loading'
    : query.isError
      ? 'error'
      : query.data.items.length === 0
        ? 'empty'
        : 'groups';
  return (
    <Swap state={state}>
      {query.isPending ? (
        <div aria-busy="true" className={cx('flex flex-col gap-2', padding)}>
          {Array.from({ length: placeholders }, (_, index) => (
            <Skeleton key={index} className={variant === 'page' ? 'h-16' : 'h-12'} />
          ))}
        </div>
      ) : query.isError ? (
        <div className={padding}>
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        </div>
      ) : query.data.items.length === 0 ? (
        <EmptyState
          icon={<LuBellOff />}
          title={t('list.emptyTitle')}
          description={t('list.emptyDescription')}
          className="px-4 py-8"
        />
      ) : (
        groupByRecency(query.data.items, perGroup).map((group) => (
          <NotificationGroup key={group.day} group={group} role={role} variant={variant} />
        ))
      )}
    </Swap>
  );
}
