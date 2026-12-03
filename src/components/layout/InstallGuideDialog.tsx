import { useTranslation } from 'react-i18next';
import { LuShare } from 'react-icons/lu';
import { Button, Dialog } from '@components/ui';

const IOS_STEPS = ['iosStep1', 'iosStep2', 'iosStep3'] as const;

export function InstallGuideDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('pwa');
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('install.iosTitle')}
      description={t('install.iosDescription')}
      icon={<LuShare />}
    >
      <ol className="text-text-secondary flex list-decimal flex-col gap-2 ps-5 text-[0.9375rem]/[1.5]">
        {IOS_STEPS.map((step) => (
          <li key={step}>{t(`install.${step}`)}</li>
        ))}
      </ol>
      <div className="mt-5 flex justify-end">
        <Button onClick={onClose}>{t('install.iosDone')}</Button>
      </div>
    </Dialog>
  );
}
