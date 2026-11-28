import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { CloseButton, IconButton } from '@components/ui';
import { softTones } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import { fetchVisibleAnnouncements, type VisibleAnnouncement } from '@lib/api/announcements-api';
import { useCurrentUser } from '@lib/auth/useSession';
import { cx } from '@lib/cx';
import { readDismissed, rememberDismissed } from '@lib/dismissed-announcements';
import { queryKeys } from '@lib/query-keys';
import { ANNOUNCEMENT_SEVERITIES, type AnnouncementSeverity } from './announcement-display';

const borders = {
  info: 'border-[color-mix(in_oklab,var(--role-strong)_28%,var(--border))]',
  warning: 'border-[color-mix(in_oklab,var(--warning)_40%,var(--border))]',
  critical: 'border-[color-mix(in_oklab,var(--danger)_40%,var(--border))]',
} as const;

const RANK: Record<AnnouncementSeverity, number> = { critical: 0, warning: 1, info: 2 };

const pagerButton = 'size-8 lg:size-8 [&_svg]:size-4';

interface PagerProps {
  index: number;
  total: number;
  onChange: (index: number) => void;
}

function Pager({ index, total, onChange }: PagerProps) {
  return (
    <div className="-ms-2 mt-1 flex items-center gap-1">
      <IconButton
        label="Comunicado anterior"
        icon={<LuChevronLeft />}
        onClick={() => onChange((index - 1 + total) % total)}
        className={pagerButton}
      />
      <span className="text-text-muted min-w-12 text-center text-xs font-semibold tabular-nums">
        {index + 1} de {total}
      </span>
      <IconButton
        label="Próximo comunicado"
        icon={<LuChevronRight />}
        onClick={() => onChange((index + 1) % total)}
        className={pagerButton}
      />
    </div>
  );
}

export function AnnouncementBanner({ role }: { role: Role }) {
  const user = useCurrentUser();
  const [dismissed, setDismissed] = useState(() => readDismissed(user.id));
  const [index, setIndex] = useState(0);
  const query = useQuery({
    queryKey: queryKeys.announcements.visible(role),
    queryFn: ({ signal }) => fetchVisibleAnnouncements(role, signal),
  });
  const visible = (query.data?.items ?? [])
    .filter((item) => !dismissed.includes(item.id))
    .sort((a, b) => RANK[a.severity] - RANK[b.severity]);
  const current = Math.min(index, visible.length - 1);
  const announcement: VisibleAnnouncement | undefined = visible[current];
  const live = (
    <div
      data-announcements
      aria-live={announcement?.severity === 'critical' ? 'assertive' : 'polite'}
      aria-atomic="true"
      className="sr-only"
    >
      {announcement &&
        `${ANNOUNCEMENT_SEVERITIES[announcement.severity].label}: ${announcement.title}. ${announcement.body}`}
    </div>
  );
  if (!announcement) return live;

  const severity = ANNOUNCEMENT_SEVERITIES[announcement.severity];
  const dismiss = () => {
    const next = [...dismissed, announcement.id];
    setDismissed(next);
    rememberDismissed(user.id, next);
  };

  return (
    <>
      {live}
      <section aria-label="Comunicados" className="mb-4 lg:mb-5 print:hidden">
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
            {visible.length > 1 && <Pager index={current} total={visible.length} onChange={setIndex} />}
          </div>
          <CloseButton label={`Dispensar o comunicado ${announcement.title}`} onClick={dismiss} />
        </article>
      </section>
    </>
  );
}
