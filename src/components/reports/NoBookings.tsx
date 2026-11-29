import { useTranslation } from 'react-i18next';
import { LuChartColumn } from 'react-icons/lu';
import { Card, EmptyState } from '@components/ui';

export function NoBookings() {
  const { t } = useTranslation('reports');
  return (
    <Card>
      <EmptyState
        icon={<LuChartColumn />}
        title={t('noBookings.title')}
        description={t('noBookings.description')}
      />
    </Card>
  );
}
