import { useTranslation } from 'react-i18next';
import { SectionCard, SettingRow, Switch } from '@components/ui';
import { usePushToggle } from './usePushToggle';

export function PushNotificationsSection({ userId }: { userId: string }) {
  const { t } = useTranslation('pwa');
  const { state, pending, change } = usePushToggle(userId);
  if (state === 'hidden') return null;
  return (
    <SectionCard title={t('push.title')} className="lg:flex-1">
      <SettingRow
        className="gap-4"
        title={t('push.toggle')}
        meta={state === 'denied' ? t('push.denied') : t('push.meta')}
        trailing={
          <Switch
            checked={state === 'on'}
            onCheckedChange={change}
            label={t('push.toggle')}
            labelHidden
            disabled={state === 'denied'}
            busy={pending}
          />
        }
      />
    </SectionCard>
  );
}
