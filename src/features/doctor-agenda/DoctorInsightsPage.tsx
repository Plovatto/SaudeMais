import { useTranslation } from 'react-i18next';
import { PageColumn } from '@components/layout/PageColumn';
import { PageHeader } from '@components/layout/PageHeader';
import { DoctorInsights } from './DoctorInsights';

export function DoctorInsightsPage() {
  const { t } = useTranslation('doctorInsights');
  return (
    <PageColumn>
      <PageHeader title={t('title')} />
      <DoctorInsights />
    </PageColumn>
  );
}
