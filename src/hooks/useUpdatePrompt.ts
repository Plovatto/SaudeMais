import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@components/ui';
import { applyUpdate, useUpdateReady } from '@lib/pwa/register';

export function useUpdatePrompt(): void {
  const { t } = useTranslation('pwa');
  const { show } = useToast();
  const ready = useUpdateReady();
  const announce = useEffectEvent(() =>
    show({
      message: t('update.message'),
      persistent: true,
      action: { label: t('update.action'), onClick: applyUpdate },
    }),
  );

  useEffect(() => {
    if (ready) announce();
  }, [ready]);
}
