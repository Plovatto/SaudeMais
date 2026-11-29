import { useQueryClient } from '@tanstack/react-query';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@components/ui';
import { usePendingMutation } from '@hooks/usePendingMutation';
import { ImpactDialog } from './ImpactDialog';
import { i18n } from '@lib/i18n';
import { listFormat } from '@lib/intl';
import { refreshUser, syncUser } from './user-cache';
import { userMessages } from './user-messages';
import { usersApi, type AdminUser, type DeactivationImpact } from './users-api';

export type UserAction = 'deactivate' | 'reactivate' | 'grantAdmin' | 'revokeAdmin';

interface Pending {
  action: UserAction;
  user: AdminUser;
}

const run: Record<UserAction, typeof usersApi.deactivate> = {
  deactivate: usersApi.deactivate,
  reactivate: usersApi.reactivate,
  grantAdmin: usersApi.grantAdmin,
  revokeAdmin: usersApi.revokeAdmin,
};

const DONE_KEYS = {
  deactivate: 'deactivated',
  reactivate: 'reactivated',
  grantAdmin: 'grantedAdmin',
  revokeAdmin: 'revokedAdmin',
} as const satisfies Record<UserAction, string>;

const done = (action: UserAction, name: string) => i18n.t(`adminUsers:toasts.${DONE_KEYS[action]}`, { name });

const cancellationList = listFormat({ style: 'long', type: 'conjunction' });

const describeDeactivation = ({
  futureAppointmentsAsPatient,
  futureAppointmentsAsDoctor,
}: DeactivationImpact) => {
  const parts = [
    futureAppointmentsAsPatient > 0 &&
      i18n.t('adminUsers:dialogs.deactivate.asPatient', { count: futureAppointmentsAsPatient }),
    futureAppointmentsAsDoctor > 0 &&
      i18n.t('adminUsers:dialogs.deactivate.asDoctor', { count: futureAppointmentsAsDoctor }),
  ].filter((part) => part !== false);
  const bookings = parts.length
    ? i18n.t('adminUsers:dialogs.deactivate.willCancel', { items: cancellationList().format(parts) })
    : i18n.t('adminUsers:dialogs.deactivate.none');
  return i18n.t('adminUsers:dialogs.deactivate.description', { bookings });
};

export function useUserActions(fallbackFocus?: RefObject<HTMLElement | null>) {
  const { t } = useTranslation('adminUsers');
  const queryClient = useQueryClient();
  const { mutation, pending, ask, close } = usePendingMutation({
    run: ({ action, user }: Pending) => run[action](user.id),
    success: ({ action, user }) => done(action, user.fullName),
    messages: userMessages,
    onSuccess: (updated) => syncUser(queryClient, updated),
    onError: (_error, { user }) => refreshUser(queryClient, user.id),
  });

  const request = (action: UserAction, user: AdminUser) => {
    if (action === 'reactivate') mutation.mutate({ action, user });
    else ask({ action, user });
  };

  const isBusy = (user: AdminUser, ...actions: UserAction[]) =>
    mutation.isPending &&
    mutation.variables.user.id === user.id &&
    actions.includes(mutation.variables.action);

  const confirm = () => pending && mutation.mutate(pending);
  const revoking = pending?.action === 'revokeAdmin';
  const adminChange = revoking || pending?.action === 'grantAdmin' ? pending : null;
  const name = pending?.user.fullName ?? '';

  const dialogs = (
    <>
      <ImpactDialog
        userId={pending?.action === 'deactivate' ? pending.user.id : null}
        title={t('dialogs.deactivate.title', { name })}
        confirmLabel={t('dialogs.deactivate.confirm')}
        describe={describeDeactivation}
        loading={mutation.isPending}
        onConfirm={confirm}
        onClose={close}
        fallbackFocus={fallbackFocus}
      />
      <ConfirmDialog
        open={adminChange !== null}
        tone={revoking ? 'danger' : 'primary'}
        title={t(revoking ? 'dialogs.revokeAdmin.title' : 'dialogs.grantAdmin.title', { name })}
        description={t(revoking ? 'dialogs.revokeAdmin.description' : 'dialogs.grantAdmin.description')}
        confirmLabel={t(revoking ? 'actions.removeAdmin' : 'actions.makeAdmin')}
        loading={mutation.isPending}
        onConfirm={confirm}
        onClose={close}
        fallbackFocus={fallbackFocus}
      />
    </>
  );

  return { request, dialogs, isBusy };
}
