import { useTranslation } from 'react-i18next';
import { Avatar, ListRow } from '@components/ui';
import { RoleSummary, StatusBadge } from './UserBadges';
import type { AdminUser } from './users-api';

export interface UserRowProps {
  user: AdminUser;
  isSelf: boolean;
  onOpen: (user: AdminUser) => void;
}

export function UserRow({ user, isSelf, onOpen }: UserRowProps) {
  const { t } = useTranslation('adminUsers');
  const inactive = user.deactivatedAt !== null;
  const [local = '', domain = ''] = user.email.split('@');
  return (
    <ListRow
      onClick={() => onOpen(user)}
      aria-haspopup="dialog"
      className="cursor-pointer"
      leading={<Avatar name={user.fullName} seed={user.id} muted={inactive} />}
      title={user.fullName}
      meta={
        <>
          {isSelf && `${t('self')} · `}
          {local}@<wbr />
          {domain}
        </>
      }
      trailing={
        <>
          <RoleSummary roles={user.roles} className="max-sm:hidden" />
          {inactive && <StatusBadge inactive />}
        </>
      }
    />
  );
}
