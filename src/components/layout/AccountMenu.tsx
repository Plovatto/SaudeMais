import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown, LuChevronsUpDown } from 'react-icons/lu';
import { Avatar, Menu } from '@components/ui';
import type { Area } from '@constants/areas';
import { useCurrentUser } from '@lib/auth/useSession';
import { cx } from '@lib/cx';
import { RoleLogo } from './RoleLogo';
import { useAccountItems } from './useAccountItems';
import { useInstallApp } from './useInstallApp';
import { useSignOutConfirm } from './useSignOutConfirm';

export type AccountPlacement = 'sidebar' | 'topbar';

export function AccountMenu({ area, placement }: { area: Area; placement: AccountPlacement }) {
  const user = useCurrentUser();
  const { t } = useTranslation();
  const returnFocus = useRef<HTMLButtonElement>(null);
  const logout = useSignOutConfirm(returnFocus);
  const installApp = useInstallApp();
  const onInstall = installApp.mode === 'hidden' ? undefined : installApp.install;
  const items = useAccountItems(area, logout.ask, onInstall);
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
      {installApp.dialog}
    </>
  );
}
