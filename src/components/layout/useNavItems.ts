import { useTranslation } from 'react-i18next';
import type { IconType } from 'react-icons';
import { LuBell, LuUser } from 'react-icons/lu';
import {
  navState,
  NOTIFICATIONS_PATH,
  notificationsUrl,
  pageUrl,
  profileUrl,
  type Area,
} from '@constants/areas';
import { useCanonicalPathname } from '@hooks/useCanonicalPathname';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { unreadText, useUnreadCount } from '@lib/api/notifications-api';
import { useNavBadges } from './useNavBadges';

export interface NavItem {
  key: string;
  to: string;
  label: string;
  short: string;
  icon: IconType;
  active: 'page' | 'section' | undefined;
  badge?: number | undefined;
  quiet?: boolean;
}

export const countLabel = (count: number) => (count > 99 ? '99+' : String(count));

export function useBadgeText() {
  const { t } = useTranslation('nav');
  return ({ key, badge = 0 }: NavItem) => {
    if (key === 'notificacoes') return unreadText(badge);
    return t(key === 'agendamentos' ? 'badges.scheduled' : 'badges.pending', { count: badge });
  };
}

export const ariaCurrent = ({ active }: Pick<NavItem, 'active'>) => (active === 'section' ? 'true' : active);

export function useNavItems(area: Area) {
  const { t } = useTranslation('nav');
  const pathname = useCanonicalPathname();
  const localize = useLocalizedPath();
  const badges = useNavBadges(area.role);
  const unread = useUnreadCount(area.role) ?? 0;
  const menu: NavItem[] = area.pages.flatMap((page) =>
    page.nav
      ? [
          {
            key: page.path,
            to: localize(pageUrl(area, page)),
            label: t(page.nav.label),
            short: t(page.nav.short ?? page.nav.label),
            icon: page.nav.icon,
            active: navState(area, page.path, pathname),
            badge: page.nav.badge && badges[page.nav.badge],
            quiet: page.nav.badge === 'patient-upcoming',
          },
        ]
      : [],
  );
  const account: NavItem[] = [
    {
      key: 'notificacoes',
      to: localize(notificationsUrl(area.role)),
      label: t('pages.notifications'),
      short: t('pages.notificationsShort'),
      icon: LuBell,
      active: pathname === NOTIFICATIONS_PATH ? 'page' : undefined,
      badge: unread,
    },
    {
      key: 'perfil',
      to: localize(profileUrl(area.role)),
      label: t('pages.profile'),
      short: t('pages.profileShort'),
      icon: LuUser,
      active: pathname === profileUrl(area.role) ? 'page' : undefined,
    },
  ];
  const tabs = area.tabs.flatMap((path) => menu.find((item) => item.key === path) ?? []);
  const fab: NavItem | undefined = area.fab && {
    key: area.fab.path,
    to: localize(pageUrl(area, area.fab)),
    label: t(area.fab.label),
    short: t(area.fab.label),
    icon: area.fab.icon,
    active: navState(area, area.fab.path, pathname),
  };
  return { menu, account, tabs: tabs.length < 4 ? [...tabs, ...account.slice(0, 1)] : tabs, fab };
}
