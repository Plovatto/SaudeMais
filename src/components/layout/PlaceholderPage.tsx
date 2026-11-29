import { useTranslation } from 'react-i18next';
import { LuHammer } from 'react-icons/lu';
import { Card, EmptyState } from '@components/ui';
import { PageHeader } from './PageHeader';
import { APP_NAME, useRouteHandle } from './route-handle';

export function PlaceholderPage() {
  const { t } = useTranslation('nav');
  const { title } = useRouteHandle();
  return (
    <>
      <PageHeader title={title ? t(title) : APP_NAME} />
      <Card>
        <EmptyState
          icon={<LuHammer />}
          title={t('placeholder.title')}
          description={t('placeholder.description')}
        />
      </Card>
    </>
  );
}
