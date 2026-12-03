import { useTranslation } from 'react-i18next';
import { loadAuthFeature } from '@features/auth/load-auth-feature';
import { useLocalizedPath } from '@hooks/useLocalizedPath';

export const LANDING_ACTION_PATH = { signIn: '/login', signUp: '/cadastro' } as const;

export type LandingAction = keyof typeof LANDING_ACTION_PATH;

const prefetchAuth = () => {
  loadAuthFeature().catch(() => undefined);
};

export function useLandingAction(action: LandingAction) {
  const { t } = useTranslation('landing');
  const localize = useLocalizedPath();
  return {
    to: localize(LANDING_ACTION_PATH[action]),
    children: t(`actions.${action}`),
    onPointerEnter: prefetchAuth,
    onFocus: prefetchAuth,
  };
}
