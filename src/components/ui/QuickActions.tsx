import type { IconType } from 'react-icons';
import { LuArrowRight } from 'react-icons/lu';
import { Link } from 'react-router';
import { cx } from '@lib/cx';
import { hoverRing, interactiveCard, lift, sheenSweep, softTones } from './styles';

export interface QuickAction {
  to: string;
  title: string;
  hint: string;
  icon: IconType;
  primary?: boolean;
}

export interface QuickActionsProps {
  label: string;
  actions: readonly QuickAction[];
}

export function QuickActions({ label, actions }: QuickActionsProps) {
  return (
    <nav data-cascade aria-label={label} className="@container">
      <div data-cascade className="grid grid-cols-2 gap-2.5 @min-[640px]:gap-4">
        {actions.map(({ to, title, hint, icon: Icon, primary }) => (
          <Link
            key={to}
            to={to}
            data-cascade="frame"
            className={cx(
              lift,
              hoverRing,
              'group flex min-w-0 flex-col items-start gap-3 rounded-[18px] border p-4 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:gap-4 @min-[640px]:px-[22px] @min-[640px]:py-5',
              primary
                ? cx(
                    'border-role-strong bg-role-strong text-on-role shadow-card can-hover:border-role-strong-hover can-hover:bg-role-strong-hover',
                    sheenSweep,
                    'motion-safe:before:animate-sheen-once',
                  )
                : cx('border-border bg-surface text-text', interactiveCard),
            )}
          >
            <span
              className={cx(
                '@min-[640px]:rounded-card grid size-11 shrink-0 place-items-center rounded-[13px] @min-[640px]:size-[52px]',
                primary ? 'text-on-role bg-on-role/16' : softTones.info,
              )}
            >
              <Icon aria-hidden className="size-[22px]" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[0.96875rem] font-[650] tracking-[-0.01em] wrap-break-word @min-[640px]:text-[1.0625rem]">
                {title}
              </span>
              <span
                className={cx(
                  'text-xs/normal @min-[640px]:text-[0.8125rem]',
                  primary ? 'text-on-role/85' : 'text-text-secondary',
                )}
              >
                {hint}
              </span>
            </span>
            <LuArrowRight
              aria-hidden
              className={cx(
                'size-4 shrink-0 transition-transform duration-(--duration-fast) group-hover:translate-x-[3px] @max-[639px]:hidden',
                primary ? 'text-on-role' : 'text-text-muted',
              )}
            />
          </Link>
        ))}
      </div>
    </nav>
  );
}
