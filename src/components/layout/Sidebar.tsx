import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CountBadge } from '@components/ui';
import type { Area } from '@constants/areas';
import { useIncreaseCount } from '@hooks/useIncreaseCount';
import { cx } from '@lib/cx';
import { brandSurface } from '@components/ui/styles';
import { AccountMenu } from './AccountMenu';
import { Brand } from './Brand';
import { ariaCurrent, countLabel, useBadgeText, type NavItem } from './useNavItems';

function SideLink({ item }: { item: NavItem }) {
  const increases = useIncreaseCount(item.badge ?? 0);
  const badgeText = useBadgeText();
  return (
    <Link
      to={item.to}
      aria-current={ariaCurrent(item)}
      className={cx(
        'group relative isolate flex min-h-[42px] items-center gap-3 rounded-[11px] px-3 text-sm transition-colors duration-(--duration-fast)',
        item.active
          ? 'font-semibold text-white'
          : 'can-hover:bg-white/7 can-hover:text-white font-medium text-white/75',
      )}
    >
      <item.icon
        aria-hidden
        className={cx(
          'size-[18px] shrink-0',
          item.active ? 'text-role' : 'text-white/60 group-hover:text-white',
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
      {item.active ? (
        <span
          aria-hidden
          data-vt="pill"
          className="absolute inset-0 -z-10 rounded-[inherit] bg-white/13 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_4px_14px_-6px_rgb(0_0_0/0.4)]"
        />
      ) : null}
    </Link>
  );
}

function NavGroup({ label, items }: { label: string; items: NavItem[] }) {
  return (
    <nav aria-label={label} className="flex flex-col gap-0.5">
      <span className="px-3 pb-2 text-[0.6875rem] font-semibold tracking-[0.06em] text-white/60 uppercase">
        {label}
      </span>
      {items.map((item) => (
        <SideLink key={item.key} item={item} />
      ))}
    </nav>
  );
}

export function Sidebar({ area, menu, account }: { area: Area; menu: NavItem[]; account: NavItem[] }) {
  const { t } = useTranslation(['nav', 'common']);
  return (
    <aside
      data-vt="side"
      aria-label={t('sidebar')}
      className={cx(
        brandSurface,
        'sticky top-0 hidden h-dvh w-[272px] shrink-0 [scrollbar-width:none] flex-col gap-7 overflow-y-auto px-4 pt-[22px] pb-4 shadow-[inset_-1px_0_0_rgb(0_0_0/0.2)] lg:flex dark:shadow-[inset_-1px_0_0_var(--border)] print:hidden',
      )}
    >
      <Brand icon={area.icon} subtitle={area.title} />
      <NavGroup label={t('menu')} items={menu} />
      <NavGroup label={t('common:account.group')} items={account} />
      <div className="mt-auto border-t border-white/10 pt-2">
        <AccountMenu area={area} placement="sidebar" />
      </div>
    </aside>
  );
}
