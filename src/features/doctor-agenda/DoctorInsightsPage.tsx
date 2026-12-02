import { useTranslation } from 'react-i18next';
import { PageHeader } from '@components/layout/PageHeader';
import { DoctorInsights } from './DoctorInsights';

export function DoctorInsightsPage() {
  const { t } = useTranslation('doctorInsights');
  return (
    <>
      <PageHeader title={t('title')} />
      <DoctorInsights />
    </>
  );
}
