import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuChevronsUpDown, LuLogOut, LuUserRound } from 'react-icons/lu';
import { useNavigate } from 'react-router';
import { Avatar, Menu, type MenuItem } from '@components/ui';
import { areas, pageUrl, profileUrl, type Area } from '@constants/areas';
import { useCurrentUser } from '@lib/auth/useSession';
import { cx } from '@lib/cx';
import { crossfadeNextTransition } from '@lib/view-transition';
import { useLanguageItems } from './useLanguageItems';
import { RoleLogo } from './RoleLogo';
import { useSignOutConfirm } from './useSignOutConfirm';

type Placement = 'sidebar' | 'topbar';

const extraPages = (area: Area) =>
  area.pages.filter((page) => page.nav && !area.tabs.includes(page.path) && page.path !== area.fab?.path);

function useAccountItems(area: Area, placement: Placement, onSignOut: () => void): MenuItem[] {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { t } = useTranslation(['common', 'nav']);
  const languages = useLanguageItems(t('language.label'));
  const accountGroup = t('account.group');
  const owned = Object.values(areas).filter((item) => user.roles.includes(item.role));
  const switches: MenuItem[] =
    owned.length > 1
      ? owned.map((item) => ({
          label: item.label,
          group: t('account.switchProfile'),
          checked: item.role === area.role,
          media: (
            <span data-role={item.role} className="contents">
              <RoleLogo area={item} className="size-8 rounded-[10px] shadow-none [&_svg]:size-4" />
            </span>
          ),
          onSelect: () => {
            if (item.role === area.role) return;
            crossfadeNextTransition();
            void navigate(item.base, { viewTransition: true });
          },
        }))
      : [];
  const pages: MenuItem[] =
    placement === 'topbar'
      ? extraPages(area).flatMap(({ nav, path }) =>
          nav
            ? [
                {
                  label: t(`nav:${nav.label}`),
                  group: t('account.morePages'),
                  icon: <nav.icon />,
                  onSelect: () => void navigate(pageUrl(area, { path })),
                },
              ]
            : [],
        )
      : [];
  return [
    ...switches,
    ...pages,
    ...languages,
    {
      label: t('account.profile'),
      group: accountGroup,
      icon: <LuUserRound />,
      onSelect: () => void navigate(profileUrl(area.role)),
    },
    {
      label: t('account.signOut'),
      group: accountGroup,
      icon: <LuLogOut />,
      tone: 'danger',
      onSelect: onSignOut,
    },
  ];
}

export function AccountMenu({ area, placement }: { area: Area; placement: Placement }) {
  const user = useCurrentUser();
  const { t } = useTranslation();
  const returnFocus = useRef<HTMLButtonElement>(null);
  const logout = useSignOutConfirm(returnFocus);
  const items = useAccountItems(area, placement, logout.ask);
  const sidebar = placement === 'sidebar';

  return (
    <>
      <Menu
        label={t('account.menu')}
        items={items}
        surface={sidebar ? 'brand' : 'default'}
        align="start"
        groupLabels
        className={sidebar ? 'flex w-full' : 'flex min-w-0 flex-1 lg:hidden'}
        panelClassName={sidebar ? 'w-full' : 'w-[min(18rem,calc(100vw-2rem))]'}
        header={
          sidebar ? undefined : (
            <div className="flex items-center gap-3 px-4 py-3.5">
              <Avatar name={user.fullName} role={area.role} />
              <span className="min-w-0">
                <span className="text-text block truncate text-sm font-semibold">{user.fullName}</span>
                <span className="text-text-muted block truncate text-xs">{user.email}</span>
              </span>
            </div>
          )
        }
        trigger={({ ref, open, ...props }) => (
          <button
            {...props}
            ref={(node) => {
              ref.current = node;
              returnFocus.current = node;
            }}
            type="button"
            className={
              sidebar
                ? cx(
                    'rounded-tile flex w-full items-center gap-2.5 p-2 text-start transition-colors duration-(--duration-fast)',
                    open ? 'bg-white/10' : 'can-hover:bg-white/7',
                  )
                : 'rounded-field -m-1 flex min-w-0 flex-1 items-center gap-3 p-1 text-start'
            }
          >
            {sidebar ? (
              <>
                <Avatar
                  name={user.fullName}
                  role={area.role}
                  className="shadow-[0_0_0_2px_rgb(255_255_255/0.18)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] leading-snug font-semibold">
                    {user.fullName}
                  </span>
                  <span className="block truncate text-xs text-white/60">{user.email}</span>
                </span>
                <LuChevronsUpDown aria-hidden className="size-4 shrink-0 text-white/60" />
              </>
            ) : (
              <>
                <RoleLogo area={area} />
                <span className="flex min-w-0 flex-col">
                  <span className="text-text-secondary flex items-center gap-1 text-[1.0625rem] leading-tight font-bold tracking-[-0.01em]">
                    {area.label}
                    <LuChevronDown
                      aria-hidden
                      className={cx(
                        'text-text-muted size-4 shrink-0 transition-transform duration-(--duration-base) ease-in-out',
                        open && 'rotate-180',
                      )}
                    />
                  </span>
                  <span className="text-text-muted truncate text-[0.78125rem]">{user.fullName}</span>
                </span>
              </>
            )}
            <span className="sr-only">{t('account.openMenu')}</span>
          </button>
        )}
      />
      {logout.dialog}
    </>
  );
}
