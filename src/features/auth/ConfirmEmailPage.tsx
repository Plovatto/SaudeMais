import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormAlert, Spinner, SuccessCheck, useToast } from '@components/ui';
import { ApiError } from '@lib/api/api-error';
import { useSessionToken } from '@lib/auth/useSession';
import { useSignOut } from '@lib/auth/useSignOut';
import { errorMessage, messageFor } from '@lib/messages/errors';
import { verifyEmail } from './auth-api';
import { AuthFooterLink, AuthLink } from './AuthFooterLink';
import { AuthScreen } from './AuthScreen';
import { AuthSubmit } from './AuthSubmit';
import { useHashToken } from './useHashToken';
import { useSignIn } from './useSignIn';

const INVALID_CODE = 'INVALID_VERIFICATION_TOKEN';

type Status =
  { kind: 'verifying' } | { kind: 'invalid' } | { kind: 'switch' } | { kind: 'failed'; message: string };

function initialStatus(token: string | null, hasSession: boolean): Status {
  if (!token) return { kind: 'invalid' };
  return hasSession ? { kind: 'switch' } : { kind: 'verifying' };
}

export function ConfirmEmailPage() {
  const { t } = useTranslation(['auth', 'common', 'nav']);
  const token = useHashToken();
  const { show } = useToast();
  const { done, signIn } = useSignIn();
  const signOut = useSignOut();
  const sessionToken = useSessionToken();
  const [status, setStatus] = useState<Status>(() => initialStatus(token, sessionToken !== null));
  const started = useRef(false);

  const verify = useCallback(async () => {
    if (!token) return;
    try {
      await signIn(await verifyEmail(token), false);
      show({ message: t('confirm.welcome'), tone: 'success' });
    } catch (error) {
      setStatus(
        error instanceof ApiError && error.code === INVALID_CODE
          ? { kind: 'invalid' }
          : { kind: 'failed', message: errorMessage(error) },
      );
    }
  }, [token, signIn, show, t]);

  useEffect(() => {
    if (started.current || status.kind !== 'verifying') return;
    started.current = true;
    void verify();
  }, [verify, status.kind]);

  const retry = async () => {
    started.current = true;
    setStatus({ kind: 'verifying' });
    if (status.kind === 'switch') await signOut({ redirect: false });
    await verify();
  };

  return (
    <AuthScreen
      art="confirm"
      title={t(`confirm.titles.${status.kind}`)}
      subtitle={t(status.kind === 'invalid' ? 'confirm.invalidSubtitle' : 'confirm.subtitle')}
    >
      {status.kind === 'verifying' && (
        <div role="status" className="text-text-secondary flex items-center gap-3 text-sm">
          {done ? (
            <SuccessCheck label={t('confirm.confirmed')} className="size-14" />
          ) : (
            <>
              <Spinner className="text-role-text size-5" />
              {t('confirm.verifying')}
            </>
          )}
        </div>
      )}
      {(status.kind === 'failed' || status.kind === 'switch') && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void retry();
          }}
          className="flex flex-col gap-5"
        >
          {status.kind === 'switch' ? (
            <FormAlert tone="warning" role="note">
              {t('confirm.switchNotice')}
            </FormAlert>
          ) : (
            <FormAlert>{status.message}</FormAlert>
          )}
          <AuthSubmit>
            {status.kind === 'switch' ? t('confirm.switchAction') : t('common:actions.retry')}
          </AuthSubmit>
        </form>
      )}
      {status.kind === 'invalid' && (
        <>
          <FormAlert>
            <span>
              {messageFor(INVALID_CODE)} <AuthLink to="/cadastro">{t('confirm.createAgain')}</AuthLink>
            </span>
          </FormAlert>
          <AuthFooterLink question={t('confirm.alreadyConfirmed')} label={t('signIn')} to="/login" />
        </>
      )}
    </AuthScreen>
  );
}
