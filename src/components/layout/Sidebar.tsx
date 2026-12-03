import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CountBadge } from '@components/ui';
import type { Area } from '@constants/areas';
import { useIncreaseCount } from '@hooks/useIncreaseCount';
import { useIndicator, type IndicatorBox } from '@hooks/useIndicator';
import { cascade, joinCascade } from '@lib/cascade';
import { MOTION_MS } from '@lib/motion';
import { cx } from '@lib/cx';
import { brandSurface } from '@components/ui/styles';
import { AccountMenu } from './AccountMenu';
import { Brand } from './Brand';
import { ariaCurrent, countLabel, useBadgeText, type NavItem } from './useNavItems';

function SideLink({ item, onNavigate }: { item: NavItem; onNavigate?: (() => void) | undefined }) {
  const increases = useIncreaseCount(item.badge ?? 0);
  const badgeText = useBadgeText();
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={ariaCurrent(item)}
      className={cx(
        'group relative flex min-h-[42px] items-center gap-3 rounded-[11px] px-3 text-sm transition-[background-color,color] duration-(--duration-base) ease-out',
        item.active
          ? 'font-semibold text-white'
          : 'can-hover:bg-white/7 can-hover:text-white font-medium text-white/75',
      )}
    >
      <item.icon
        aria-hidden
        className={cx(
          'size-[18px] shrink-0 transition-[color,translate] duration-(--duration-base) ease-out',
          item.active
            ? 'text-role motion-safe:animate-pop'
            : 'can-hover:group-hover:translate-x-0.5 text-white/60 group-hover:text-white',
        )}
      />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge ? (
        <>
          <CountBadge
            key={increases}
            inline
            className={cx(
              'motion-safe:animate-badge',
              item.quiet
                ? 'bg-white/14 text-white'
                : 'bg-role text-[color-mix(in_oklab,var(--role-deep)_75%,#000)]',
            )}
          >
            {countLabel(item.badge)}
          </CountBadge>
          <span className="sr-only">, {badgeText(item)}</span>
        </>
      ) : null}
    </Link>
  );
}

function NavGroup({
  label,
  items,
  onNavigate,
}: {
  label: string;
  items: NavItem[];
  onNavigate?: (() => void) | undefined;
}) {
  return (
    <nav aria-label={label} data-cascade className="flex flex-col gap-0.5">
      <span className="px-3 pb-2 text-[0.6875rem] font-semibold tracking-[0.06em] text-white/60 uppercase">
        {label}
      </span>
      {items.map((item) => (
        <SideLink key={item.key} item={item} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}

const ACTIVE_LINK = { active: 'a[aria-current]', item: 'a' };

function ActivePill({ box, ref }: { box: IndicatorBox; ref: Ref<HTMLSpanElement> }) {
  return (
    <span
      ref={ref}
      aria-hidden
      className={cx(
        'pointer-events-none absolute top-0 left-0 rounded-[11px] bg-white/13 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_4px_14px_-6px_rgb(0_0_0/0.4)] forced-color-adjust-none forced-colors:bg-[Highlight]',
        box.animate &&
          'transition-[translate,width,height] duration-(--duration-sheet) ease-(--ease-sheet) motion-reduce:transition-none',
      )}
      style={{ translate: `${box.left}px ${box.top}px`, width: box.width, height: box.height }}
    />
  );
}

export interface SidePanelProps {
  area: Area;
  menu: NavItem[];
  account: NavItem[];
  onNavigate?: (() => void) | undefined;
  action?: ReactNode;
  vt?: string | undefined;
  className?: string | undefined;
}

export function SidePanel({ area, menu, account, onNavigate, action, vt, className }: SidePanelProps) {
  const { t } = useTranslation(['nav', 'common']);
  const asideRef = useRef<HTMLElement>(null);
  const activeKey = [...menu, ...account].find((item) => item.active)?.key ?? '';
  const pill = useIndicator(asideRef, activeKey, true, ACTIVE_LINK);
  const cascadeStart = onNavigate ? MOTION_MS.fast : 0;
  useLayoutEffect(
    () => (asideRef.current ? cascade(asideRef.current, { start: cascadeStart }) : undefined),
    [cascadeStart],
  );
  const pillRef = useRef<HTMLSpanElement>(null);
  const hasPill = pill !== null;
  useLayoutEffect(() => {
    const aside = asideRef.current;
    if (!hasPill || !aside || !pillRef.current) return undefined;
    return joinCascade(pillRef.current, aside.querySelector(ACTIVE_LINK.active), aside);
  }, [hasPill]);
  return (
    <aside
      ref={asideRef}
      data-vt={vt}
      aria-label={t('sidebar')}
      className={cx(
        brandSurface,
        'relative flex [scrollbar-width:none] flex-col gap-7 overflow-y-auto px-4 pt-[22px] pb-4',
        className,
      )}
    >
      {pill && <ActivePill ref={pillRef} box={pill} />}
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Brand icon={area.icon} subtitle={area.title} />
        </div>
        {action}
      </div>
      <NavGroup label={t('menu')} items={menu} onNavigate={onNavigate} />
      <NavGroup label={t('common:account.group')} items={account} onNavigate={onNavigate} />
      <div className="mt-auto border-t border-white/10 pt-2">
        <AccountMenu area={area} placement="sidebar" />
      </div>
    </aside>
  );
}

export function Sidebar({ area, menu, account }: Pick<SidePanelProps, 'area' | 'menu' | 'account'>) {
  return (
    <SidePanel
      area={area}
      menu={menu}
      account={account}
      vt="side"
      className="sticky top-0 hidden h-dvh w-[272px] shrink-0 shadow-[inset_-1px_0_0_rgb(0_0_0/0.2)] lg:flex dark:shadow-[inset_-1px_0_0_var(--border)] print:hidden"
    />
  );
}
