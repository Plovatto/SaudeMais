import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { errorMessage, type MessageOverrides } from '@lib/messages/errors';
import { Button } from './Button';
import { FormAlert } from './FormAlert';
import { sectionPad } from './styles';

export interface QueryErrorProps {
  error: unknown;
  onRetry: () => void;
  messages?: MessageOverrides;
  padded?: boolean;
}

export function QueryError({ error, onRetry, messages, padded = false }: QueryErrorProps) {
  const { t } = useTranslation();
  return (
    <div className={cx('flex flex-col items-start gap-3', padded && sectionPad)}>
      <FormAlert>{errorMessage(error, messages)}</FormAlert>
      <Button variant="secondary" onClick={onRetry}>
        {t('actions.retry')}
      </Button>
    </div>
  );
}
