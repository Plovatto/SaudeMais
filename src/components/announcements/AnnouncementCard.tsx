import type { ReactNode } from 'react';
import { Swap } from '@components/ui';
import { softTones, tileLarge } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { ANNOUNCEMENT_SEVERITIES, type AnnouncementSeverity } from './announcement-display';

const tones: Record<AnnouncementSeverity, string> = {
  info: '[--tone:var(--info)] [--tone-text:var(--info)]',
  warning: '[--tone:var(--warning)] [--tone-text:var(--warning-text)]',
  critical: '[--tone:var(--danger)] [--tone-text:var(--danger-text)]',
};

export interface AnnouncementCardProps {
  announcement: { id?: string; title: string; body: string; severity: AnnouncementSeverity };
  label?: string;
  direction?: number;
  footer?: ReactNode;
  action?: ReactNode;
}

export function AnnouncementCard({
  announcement,
  label,
  direction = 0,
  footer,
  action,
}: AnnouncementCardProps) {
  const severity = ANNOUNCEMENT_SEVERITIES[announcement.severity];
  return (
    <article
      aria-label={label ?? `${severity.label}: ${announcement.title}`}
      className={cx(
        tones[announcement.severity],
        'rounded-card shadow-card relative flex flex-wrap items-start gap-x-3 gap-y-1.5 overflow-hidden border border-[color-mix(in_oklab,var(--tone)_35%,var(--border))] bg-[color-mix(in_oklab,var(--tone)_6%,var(--surface))] py-3 ps-3.5 pe-2 transition-[background-color,border-color] duration-(--duration-slow) ease-out sm:py-3.5 sm:ps-4 sm:pe-2.5 lg:ps-5',
        'before:absolute before:inset-y-0 before:start-0 before:w-1 before:bg-(--tone) before:transition-colors before:duration-(--duration-slow)',
      )}
    >
      <Swap state={announcement.id ?? announcement.severity} direction={() => direction} sequential>
        <div data-cascade className="flex min-w-0 flex-1 items-start gap-3 sm:gap-3.5">
          <span
            aria-hidden
            className={cx(
              tileLarge,
              softTones[severity.tone],
              'max-sm:size-8 max-sm:rounded-[10px] max-sm:[&_svg]:size-4',
            )}
          >
            <severity.icon />
          </span>
          <div data-cascade className="flex min-w-0 flex-1 flex-col gap-0.5 pt-px">
            <p className="text-[0.6875rem] font-bold tracking-[0.06em] text-(--tone-text) uppercase">
              {severity.label}
            </p>
            <p className="text-text text-sm font-semibold break-words">{announcement.title}</p>
            <p className="text-text-secondary text-[0.8125rem] break-words whitespace-pre-line">
              {announcement.body}
            </p>
          </div>
        </div>
      </Swap>
      {footer && (
        <div className="flex shrink-0 items-center max-sm:order-last max-sm:basis-full max-sm:ps-9">
          {footer}
        </div>
      )}
      {action && <div className="shrink-0">{action}</div>}
    </article>
  );
}
