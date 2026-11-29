import { useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LuLogOut } from 'react-icons/lu';
import { ConfirmDialog } from '@components/ui';
import { useSignOut } from '@lib/auth/useSignOut';

export function useSignOutConfirm(fallbackFocus?: RefObject<HTMLElement | null>) {
  const { t } = useTranslation();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const dialog = (
    <ConfirmDialog
      open={open}
      onClose={() => setOpen(false)}
      title={t('account.signOutConfirm.title')}
      description={t('account.signOutConfirm.description')}
      icon={<LuLogOut />}
      centered
      tone="primary"
      cancelLabel={t('account.signOutConfirm.cancel')}
      confirmLabel={t('account.signOutConfirm.confirm')}
      loading={leaving}
      fallbackFocus={fallbackFocus}
      onConfirm={() => {
        setLeaving(true);
        void signOut();
      }}
    />
  );

  return { ask: () => setOpen(true), dialog };
}
