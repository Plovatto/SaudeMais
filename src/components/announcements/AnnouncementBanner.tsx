import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { CloseButton, IconButton, Reveal } from '@components/ui';
import { softTones } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import { usePresence } from '@hooks/usePresence';
import { fetchVisibleAnnouncements, type VisibleAnnouncement } from '@lib/api/announcements-api';
import { useCurrentUser } from '@lib/auth/useSession';
import { cx } from '@lib/cx';
import { focusMain } from '@lib/focus';
import { readDismissed, rememberDismissed } from '@lib/dismissed-announcements';
import { MOTION_MS } from '@lib/motion';
import { queryKeys } from '@lib/query-keys';
import { ANNOUNCEMENT_SEVERITIES, type AnnouncementSeverity } from './announcement-display';

const borders = {
  info: 'border-[color-mix(in_oklab,var(--role-strong)_28%,var(--border))]',
  warning: 'border-[color-mix(in_oklab,var(--warning)_40%,var(--border))]',
  critical: 'border-[color-mix(in_oklab,var(--danger)_40%,var(--border))]',
} as const;

const RANK: Record<AnnouncementSeverity, number> = { critical: 0, warning: 1, info: 2 };

const pagerButton = 'size-8 lg:size-8 [&_svg]:size-4';

type Direction = -1 | 0 | 1;

const slides: Record<Direction, string | undefined> = {
  [-1]: 'motion-safe:animate-nudge [--nudge:-8px]',
  0: undefined,
  1: 'motion-safe:animate-nudge [--nudge:8px]',
};

interface PagerProps {
  index: number;
  total: number;
  onChange: (index: number, direction: Direction) => void;
}

function Pager({ index, total, onChange }: PagerProps) {
  const { t } = useTranslation('announcements');
  return (
    <div className="-ms-2 mt-1 flex items-center gap-1">
      <IconButton
        label={t('banner.previous')}
        icon={<LuChevronLeft />}
        onClick={() => onChange((index - 1 + total) % total, -1)}
        className={pagerButton}
      />
      <span className="text-text-muted min-w-12 text-center text-xs font-semibold tabular-nums">
        {t('banner.position', { index: index + 1, total })}
      </span>
      <IconButton
        label={t('banner.next')}
        icon={<LuChevronRight />}
        onClick={() => onChange((index + 1) % total, 1)}
        className={pagerButton}
      />
    </div>
  );
}

export function AnnouncementBanner({ role }: { role: Role }) {
  const { t } = useTranslation('announcements');
  const user = useCurrentUser();
  const [dismissed, setDismissed] = useState(() => readDismissed(user.id));
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<Direction>(0);
  const query = useQuery({
    queryKey: queryKeys.announcements.visible(role),
    queryFn: ({ signal }) => fetchVisibleAnnouncements(role, signal),
  });
  const visible = (query.data?.items ?? [])
    .filter((item) => !dismissed.includes(item.id))
    .sort((a, b) => RANK[a.severity] - RANK[b.severity]);
  const current = Math.min(index, visible.length - 1);
  const latest: VisibleAnnouncement | undefined = visible[current];
  const [held, setHeld] = useState(latest);
  if (latest && latest !== held) setHeld(latest);
  const presence = usePresence(latest !== undefined, MOTION_MS.baseExit);
  const announcement = latest ?? (presence.mounted ? held : undefined);
  const live = (
    <div
      data-announcements
      aria-live={latest?.severity === 'critical' ? 'assertive' : 'polite'}
      aria-atomic="true"
      className="sr-only"
    >
      {latest && `${ANNOUNCEMENT_SEVERITIES[latest.severity].label}: ${latest.title}. ${latest.body}`}
    </div>
  );
  if (!announcement) return live;

  const severity = ANNOUNCEMENT_SEVERITIES[announcement.severity];
  const dismiss = () => {
    const next = [...dismissed, announcement.id];
    setDirection(1);
    setDismissed(next);
    rememberDismissed(user.id, next);
    if (visible.length === 1) focusMain();
  };
  const page = (next: number, towards: Direction) => {
    setDirection(towards);
    setIndex(next);
  };
  const slide = slides[direction];

  return (
    <>
      {live}
      <section
        aria-label={t('banner.label')}
        className="motion-safe:animate-reveal-down mb-4 lg:mb-5 print:hidden"
      >
        <article
          aria-label={`${severity.label}: ${announcement.title}`}
          inert={presence.leaving}
          className={cx(
            'rounded-card bg-surface shadow-card flex items-start gap-3 border py-3 ps-3.5 pe-2 transition-colors duration-(--duration-base) lg:ps-4',
            borders[announcement.severity],
            presence.leaving && 'motion-safe:animate-fade-out',
          )}
        >
          <span
            key={announcement.id}
            aria-hidden
            className={cx(
              'mt-0.5 grid size-8 shrink-0 place-items-center rounded-[10px] [&_svg]:size-4',
              softTones[severity.tone],
              slide,
            )}
          >
            <severity.icon />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-1">
            <div key={announcement.id} className={cx('flex flex-col gap-0.5', slide)}>
              <p className="text-text text-sm font-semibold break-words">{announcement.title}</p>
              <p className="text-text-secondary text-[0.8125rem] break-words whitespace-pre-line">
                {announcement.body}
              </p>
            </div>
            <Reveal value={visible.length > 1 || null} className="[--reveal-gap:--spacing(0.5)]">
              {() => <Pager index={current} total={visible.length} onChange={page} />}
            </Reveal>
          </div>
          <CloseButton label={t('banner.dismiss', { title: announcement.title })} onClick={dismiss} />
        </article>
      </section>
    </>
  );
}
