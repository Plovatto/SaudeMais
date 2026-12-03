import { useTranslation } from 'react-i18next';
import { Avatar, ListRow } from '@components/ui';
import { RoleSummary, SpecialtyLimitBadge, StatusBadge } from './UserBadges';
import { deletedOn, shownName } from './user-identity';
import type { AdminUser } from './users-api';

export interface UserRowProps {
  user: AdminUser;
  isSelf: boolean;
  onOpen: (user: AdminUser) => void;
}

export function UserRow({ user, isSelf, onOpen }: UserRowProps) {
  const { t } = useTranslation('adminUsers');
  const inactive = user.deactivatedAt !== null;
  const deleted = deletedOn(user);
  const name = shownName(user);
  const [local = '', domain = ''] = user.email.split('@');
  return (
    <ListRow
      onClick={() => onOpen(user)}
      aria-haspopup="dialog"
      compact
      className="cursor-pointer"
      leading={<Avatar name={name} seed={user.id} muted={inactive} />}
      title={name}
      meta={
        deleted ?? (
          <>
            {isSelf && `${t('self')} · `}
            {local}@<wbr />
            {domain}
          </>
        )
      }
      trailing={
        <>
          <RoleSummary roles={user.roles} className="max-sm:hidden" />
          {user.exceedsSpecialtyLimit && <SpecialtyLimitBadge />}
          {inactive && <StatusBadge inactive deleted={deleted !== null} />}
        </>
      }
    />
  );
}
