import { useTranslation } from 'react-i18next';
import { LuDownload, LuLogOut, LuUserRound } from 'react-icons/lu';
import { useNavigate } from 'react-router';
import type { MenuItem } from '@components/ui';
import { areas, profileUrl, type Area } from '@constants/areas';
import { useCurrentUser } from '@lib/auth/useSession';
import { crossfadeNextTransition } from '@lib/view-transition';
import { RoleLogo } from './RoleLogo';
import { useLanguageItems } from './useLanguageItems';

export function useAccountItems(area: Area, onSignOut: () => void, onInstall?: () => void): MenuItem[] {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { t } = useTranslation(['common', 'nav', 'pwa']);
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
  return [
    ...switches,
    ...languages,
    {
      label: t('account.profile'),
      group: accountGroup,
      icon: <LuUserRound />,
      onSelect: () => void navigate(profileUrl(area.role)),
    },
    ...(onInstall
      ? [{ label: t('pwa:install.title'), group: accountGroup, icon: <LuDownload />, onSelect: onInstall }]
      : []),
    {
      label: t('account.signOut'),
      group: accountGroup,
      icon: <LuLogOut />,
      tone: 'danger',
      onSelect: onSignOut,
    },
  ];
}
