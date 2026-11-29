import type { ReactNode } from 'react';
import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { ANNOUNCEMENT_SEVERITIES, type AnnouncementSeverity } from './announcement-display';

const surfaces: Record<AnnouncementSeverity, string> = {
  info: 'bg-surface border-[color-mix(in_oklab,var(--role-strong)_28%,var(--border))]',
  warning:
    'bg-[color-mix(in_oklab,var(--warning)_7%,var(--surface))] border-[color-mix(in_oklab,var(--warning)_40%,var(--border))]',
  critical:
    'bg-[color-mix(in_oklab,var(--danger)_8%,var(--surface))] border-[color-mix(in_oklab,var(--danger)_45%,var(--border))] border-s-[3px]',
};

export interface AnnouncementCardProps {
  announcement: { id?: string; title: string; body: string; severity: AnnouncementSeverity };
  label?: string;
  leaving?: boolean;
  slide?: string | undefined;
  footer?: ReactNode;
  action?: ReactNode;
}

export function AnnouncementCard({
  announcement,
  label,
  leaving = false,
  slide,
  footer,
  action,
}: AnnouncementCardProps) {
  const severity = ANNOUNCEMENT_SEVERITIES[announcement.severity];
  return (
    <article
      aria-label={label ?? `${severity.label}: ${announcement.title}`}
      inert={leaving}
      className={cx(
        'rounded-card shadow-card flex items-start gap-3 border py-3 ps-3.5 pe-2 transition-colors duration-(--duration-base) lg:ps-4',
        surfaces[announcement.severity],
        leaving && 'motion-safe:animate-fade-out',
      )}
    >
      <span
        key={announcement.id}
        aria-hidden
        className={cx(
          'mt-0.5 grid size-8 shrink-0 place-items-center rounded-[10px] transition-colors duration-(--duration-base) [&_svg]:size-4',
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
        {footer}
      </div>
      {action}
    </article>
  );
}
