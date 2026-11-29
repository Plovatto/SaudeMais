import { useTranslation } from 'react-i18next';
import { StatusChip } from '@components/ui';

const TONES = { requested: 'warning', scheduled: 'info', done: 'success' } as const;

export function RecordStatusChip({ status }: { status: keyof typeof TONES }) {
  const { t } = useTranslation('visitRecord');
  return <StatusChip tone={TONES[status]}>{t(`record.status.${status}`)}</StatusChip>;
}
