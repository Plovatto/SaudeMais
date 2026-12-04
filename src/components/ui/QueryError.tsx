import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';
import { errorMessage, type MessageOverrides } from '@lib/messages/errors';
import { Button } from './Button';
import { FormAlert } from './FormAlert';
import { sectionPad } from './styles';

interface QueryErrorBase {
  messages?: MessageOverrides;
  padded?: boolean;
}

interface QueryErrorManual extends QueryErrorBase {
  error: unknown;
  onRetry: () => void;
  query?: never;
}

interface QueryErrorFromQuery extends QueryErrorBase {
  query: { error: unknown; refetch: () => unknown };
  error?: never;
  onRetry?: never;
}

export type QueryErrorProps = QueryErrorManual | QueryErrorFromQuery;

export function QueryError({ messages, padded = false, ...source }: QueryErrorProps) {
  const { t } = useTranslation();
  const error = source.query ? source.query.error : source.error;
  const onRetry = source.query
    ? () => void source.query.refetch()
    : source.onRetry;
  return (
    <div className={cx('flex flex-col items-start gap-3', padded && sectionPad)}>
      <FormAlert>{errorMessage(error, messages)}</FormAlert>
      <Button variant="secondary" onClick={onRetry}>
        {t('actions.retry')}
      </Button>
    </div>
  );
}
