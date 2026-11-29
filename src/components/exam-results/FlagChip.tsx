import { useTranslation } from 'react-i18next';
import { StatusChip } from '@components/ui';
import { flagLabel, flags } from './result-flags';
import type { ResultItem } from './ResultVersion';

export function FlagChip({ flag }: { flag: ResultItem['flag'] }) {
  const { t } = useTranslation('results');
  const { tone, icon } = flags[flag];
  return (
    <StatusChip tone={tone} icon={icon}>
      {flagLabel(t, flag)}
    </StatusChip>
  );
}
