import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { ListRow, Reveal, Skeleton } from '@components/ui';
import { cx } from '@lib/cx';
import { overline } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import type { UserNotification } from '@lib/api/models';
import { useMarkNotificationRead } from '@lib/api/notifications-api';
import { formatRelative } from '@lib/date';
import { notificationTarget, notificationText } from '@lib/messages/notifications';

export interface LastNotificationProps {
  notification: UserNotification;
  role: Role;
}

export function LastNotification({ notification, role }: LastNotificationProps) {
  const { t } = useTranslation('notificationsPage');
  const labelId = useId();
  const markRead = useMarkNotificationRead();
  const { title, body } = notificationText(notification);
  const unread = notification.readAt === null;

  return (
    <section aria-labelledby={labelId}>
      <h2 id={labelId} className="sr-only">
        {t('last.heading')}
      </h2>
      <ListRow
        to={notificationTarget(notification, role)}
        onClick={() => markRead(notification)}
        className="rounded-card border-border bg-surface shadow-card border"
        leading={null}
        title={
          <>
            <span className={cx(overline, 'mb-1 flex items-center gap-1.5')}>
              {unread && <span aria-hidden className="bg-role-strong size-1.5 shrink-0 rounded-full" />}
              {t('last.label')}
              <span aria-hidden>·</span>
              <time dateTime={notification.createdAt} className="normal-case">
                {formatRelative(notification.createdAt)}
              </time>
            </span>
            {title}
            {unread && <span className="sr-only">{t('unreadFlag')}</span>}
          </>
        }
        meta={<span className="line-clamp-2 break-words lg:line-clamp-1">{body}</span>}
      />
    </section>
  );
}

const PENDING = 'pending';

export interface HomeNoticeProps {
  notification: UserNotification | null | undefined;
  pending: boolean;
  role: Role;
}

export function HomeNotice({ notification, pending, role }: HomeNoticeProps) {
  return (
    <Reveal
      value={pending ? PENDING : notification}
      className="[--reveal-gap:--spacing(4)] lg:[--reveal-gap:--spacing(5)]"
    >
      {(shown) =>
        shown === PENDING ? (
          <Skeleton aria-hidden className="rounded-card h-[109px] lg:h-[89px]" />
        ) : (
          <div className="motion-safe:animate-fade-quick">
            <LastNotification notification={shown} role={role} />
          </div>
        )
      }
    </Reveal>
  );
}
