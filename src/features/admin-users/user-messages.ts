import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

const KEYS = { NOT_FOUND: 'notFound', USER_INACTIVE: 'inactive', ACCOUNT_ANONYMIZED: 'anonymized' } as const;

export const userMessages = liveLabels({}, Object.keys(KEYS) as (keyof typeof KEYS)[], (code) =>
  i18n.t(`adminUsers:messages.${KEYS[code]}`),
);
