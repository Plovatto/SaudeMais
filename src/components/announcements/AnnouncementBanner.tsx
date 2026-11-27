import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { CloseButton } from '@components/ui';
import { softTones } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import { fetchVisibleAnnouncements, type VisibleAnnouncement } from '@lib/api/announcements-api';
import { useCurrentUser } from '@lib/auth/useSession';
import { cx } from '@lib/cx';
import { readDismissed, rememberDismissed } from '@lib/dismissed-announcements';
import { queryKeys } from '@lib/query-keys';
import { ANNOUNCEMENT_SEVERITIES } from './announcement-display';

const borders = {
  info: 'border-[color-mix(in_oklab,var(--role-strong)_28%,var(--border))]',
  warning: 'border-[color-mix(in_oklab,var(--warning)_40%,var(--border))]',
  critical: 'border-[color-mix(in_oklab,var(--danger)_40%,var(--border))]',
} as const;

function AnnouncementItem({
  announcement,
  onDismiss,
}: {
  announcement: VisibleAnnouncement;
  onDismiss: () => void;
}) {
  const severity = ANNOUNCEMENT_SEVERITIES[announcement.severity];
  return (
    <article
      aria-label={`${severity.label}: ${announcement.title}`}
      className={cx(
        'rounded-card bg-surface shadow-card flex items-start gap-3 border py-3 ps-3.5 pe-2 lg:ps-4',
        borders[announcement.severity],
      )}
    >
      <span
        aria-hidden
        className={cx(
          'mt-0.5 grid size-8 shrink-0 place-items-center rounded-[10px] [&_svg]:size-4',
          softTones[severity.tone],
        )}
      >
        <severity.icon />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-1">
        <p className="text-text text-sm font-semibold break-words">{announcement.title}</p>
        <p className="text-text-secondary text-[0.8125rem] break-words whitespace-pre-line">
          {announcement.body}
        </p>
      </div>
      <CloseButton label={`Dispensar o comunicado ${announcement.title}`} onClick={onDismiss} />
    </article>
  );
}

export function AnnouncementBanner({ role }: { role: Role }) {
  const user = useCurrentUser();
  const [dismissed, setDismissed] = useState(() => readDismissed(user.id));
  const query = useQuery({
    queryKey: queryKeys.announcements.visible(role),
    queryFn: ({ signal }) => fetchVisibleAnnouncements(role, signal),
  });
  const visible = (query.data?.items ?? []).filter((item) => !dismissed.includes(item.id));
  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    rememberDismissed(user.id, next);
  };

  return (
    <section aria-label="Comunicados" className="mb-4 flex flex-col gap-2 lg:mb-5 print:hidden">
      {visible.map((announcement) => (
        <AnnouncementItem
          key={announcement.id}
          announcement={announcement}
          onDismiss={() => dismiss(announcement.id)}
        />
      ))}
    </section>
  );
}
