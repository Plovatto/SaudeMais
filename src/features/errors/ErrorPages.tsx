import { useTranslation } from 'react-i18next';
import { LuSearchX, LuShieldAlert, LuTriangleAlert, LuWifiOff } from 'react-icons/lu';
import { Button, ButtonLink } from '@components/ui';
import { HOME_PAGE } from '@config/site';
import { useLocalizedPage } from '@hooks/useLocalizedPath';
import { ErrorScreen } from './ErrorScreen';

interface RetryProps {
  onRetry: () => void;
}

function HomeLink() {
  const { t } = useTranslation('errorsPage');
  const localizedPage = useLocalizedPage();
  return <ButtonLink to={localizedPage(HOME_PAGE)}>{t('home')}</ButtonLink>;
}

function RetryButton({ onRetry }: RetryProps) {
  const { t } = useTranslation();
  return <Button onClick={onRetry}>{t('actions.retry')}</Button>;
}

export function NotFoundPage() {
  const { t } = useTranslation(['errorsPage', 'nav']);
  return (
    <ErrorScreen
      icon={<LuSearchX />}
      title={t('nav:pages.notFound')}
      description={t('notFound.description')}
      action={<HomeLink />}
    />
  );
}

export function ForbiddenPage() {
  const { t } = useTranslation(['errorsPage', 'nav']);
  return (
    <ErrorScreen
      icon={<LuShieldAlert />}
      title={t('nav:pages.forbidden')}
      description={t('forbidden.description')}
      action={<HomeLink />}
    />
  );
}

export function ConnectionErrorPage({ onRetry }: RetryProps) {
  const { t } = useTranslation('errorsPage');
  return (
    <ErrorScreen
      icon={<LuWifiOff />}
      title={t('connection.title')}
      description={t('connection.description')}
      action={<RetryButton onRetry={onRetry} />}
    />
  );
}

export function UnexpectedErrorPage({ onRetry }: RetryProps) {
  const { t } = useTranslation('errorsPage');
  return (
    <ErrorScreen
      icon={<LuTriangleAlert />}
      title={t('unexpected.title')}
      description={t('unexpected.description')}
      action={<RetryButton onRetry={onRetry} />}
    />
  );
}
