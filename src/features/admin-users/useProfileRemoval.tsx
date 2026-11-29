import { useQueryClient } from '@tanstack/react-query';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { usePendingMutation } from '@hooks/usePendingMutation';
import { i18n } from '@lib/i18n';
import { ImpactDialog } from './ImpactDialog';
import { refreshUser, syncUser } from './user-cache';
import { userMessages } from './user-messages';
import { usersApi, type AdminUser, type DeactivationImpact } from './users-api';

const describeRemoval = ({ futureAppointmentsAsDoctor }: DeactivationImpact) =>
  futureAppointmentsAsDoctor > 0
    ? i18n.t('adminUsers:dialogs.removeDoctor.cancelled', { count: futureAppointmentsAsDoctor })
    : i18n.t('adminUsers:dialogs.removeDoctor.none');

export function useProfileRemoval(fallbackFocus: RefObject<HTMLElement | null>, onRemoved: () => void) {
  const { t } = useTranslation('adminUsers');
  const queryClient = useQueryClient();
  const { mutation, pending, ask, close } = usePendingMutation({
    run: (user: AdminUser) => usersApi.removeDoctorProfile(user.id),
    success: () => t('toasts.doctorRemoved'),
    messages: userMessages,
    onSuccess: (updated) => {
      syncUser(queryClient, updated);
      onRemoved();
    },
    onError: (_error, user) => refreshUser(queryClient, user.id),
  });

  const dialog = (
    <ImpactDialog
      userId={pending?.id ?? null}
      title={t('dialogs.removeDoctor.title', { name: pending?.fullName ?? '' })}
      confirmLabel={t('dialogs.removeDoctor.confirm')}
      describe={describeRemoval}
      loading={mutation.isPending}
      onConfirm={() => pending && mutation.mutate(pending)}
      onClose={close}
      fallbackFocus={fallbackFocus}
    />
  );

  return { request: ask, dismiss: close, dialog };
}
