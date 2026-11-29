import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuFilePen } from 'react-icons/lu';
import { StatusChip } from '@components/ui';
import { formatCivilDate } from '@lib/date';
import type { Version } from './ResultVersion';

export function AmendedChip({ children }: { children?: ReactNode }) {
  const { t } = useTranslation('results');
  return (
    <StatusChip tone="info" icon={<LuFilePen />}>
      {children ?? t('amended')}
    </StatusChip>
  );
}

export function ResultMeta({ version: { status, version, issuedAt } }: { version: Version }) {
  const { t } = useTranslation('results');
  return (
    <span className="text-text-muted flex flex-wrap items-center gap-2 text-xs">
      {status === 'amended' && <AmendedChip>{t('amendedVersion', { version })}</AmendedChip>}
      {t('issuedOn', { date: formatCivilDate(issuedAt) })}
    </span>
  );
}
