import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useToast } from '@components/ui';
import { pushConfigQuery } from '@lib/api/push-api';
import { errorMessage } from '@lib/messages/errors';
import {
  currentPushSubscription,
  pushPermission,
  pushSupported,
  pushToggleState,
  type PushPermission,
  type PushToggleState,
} from '@lib/pwa/push';
import { setPushOptIn } from '@lib/pwa/push-optin';
import { disablePush, enablePush } from '@lib/pwa/push-sync';
import { queryKeys } from '@lib/query-keys';

export interface PushToggle {
  state: PushToggleState;
  pending: boolean;
  change: (enabled: boolean) => void;
}

type PushChange = { enabled: false } | { enabled: true; permission: Promise<NotificationPermission> };

export function usePushToggle(userId: string): PushToggle {
  const queryClient = useQueryClient();
  const { show } = useToast();
  const supported = pushSupported();
  const [permission, setPermission] = useState<PushPermission>(pushPermission);
  const config = useQuery({ ...pushConfigQuery, enabled: supported });
  const subscription = useQuery({
    queryKey: queryKeys.push.subscription,
    queryFn: async () => (await currentPushSubscription()) !== null,
    enabled: supported,
  });
  const { mutate, isPending } = useMutation({
    mutationFn: async (change: PushChange): Promise<PushPermission> => {
      if (!change.enabled) {
        setPushOptIn(userId, false);
        await disablePush();
        return pushPermission();
      }
      const permission = await change.permission;
      if (!config.data) return permission;
      const result = await enablePush(config.data, permission);
      if (result === 'granted') setPushOptIn(userId, true);
      return result;
    },
    onSuccess: setPermission,
    onError: (error) => show({ message: errorMessage(error), tone: 'danger' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.push.subscription }),
  });

  return {
    state: pushToggleState({
      supported,
      publicKey: config.data,
      permission,
      subscribed: subscription.data === true,
    }),
    pending: isPending,
    change: (enabled) =>
      mutate(enabled ? { enabled, permission: Notification.requestPermission() } : { enabled }),
  };
}
