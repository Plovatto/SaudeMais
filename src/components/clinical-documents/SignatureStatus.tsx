import { useTranslation } from 'react-i18next';
import { LuShieldCheck } from 'react-icons/lu';
import { StatusChip } from '@components/ui';
import type { DocumentSignature } from './documents-api';

export function SignatureChip({ signature }: { signature: DocumentSignature }) {
  const { t } = useTranslation('documents');
  if (signature.status === 'signed') {
    return (
      <StatusChip tone="success" icon={<LuShieldCheck />}>
        {t('signature.signed')}
      </StatusChip>
    );
  }
  if (signature.status !== 'pending') return null;
  return (
    <StatusChip tone="warning" className="motion-safe:before:animate-pulse">
      {t('signature.pending')}
    </StatusChip>
  );
}
