import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { NewPasswordFields } from '@components/forms/NewPasswordFields';
import { FormAlert, Reveal, staggerChildren, useToast } from '@components/ui';
import { cx } from '@lib/cx';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { ApiError } from '@lib/api/api-error';
import { endSession, sessionToken } from '@lib/auth/session';
import { confirmPasswordReset } from './auth-api';
import { resetPasswordSchema, type ResetPasswordValues } from './auth-schemas';
import { useAuthNavigate } from './auth-leave';
import { AuthLink } from './AuthFooterLink';
import { AuthSubmit } from './AuthSubmit';
import { useShake } from './useShake';
import { AuthScreen } from './AuthScreen';
import { useHashToken } from './useHashToken';

export function ResetPasswordPage() {
  const { t } = useTranslation(['auth', 'common', 'nav']);
  const go = useAuthNavigate();
  const localize = useLocalizedPath();
  const [submitRef, shake] = useShake();
  const { show } = useToast();
  const token = useHashToken();
  const [invalid, setInvalid] = useState(token === null);
  const [focusInvalid, setFocusInvalid] = useState(false);
  const invalidAlert = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', passwordConfirmation: '' },
  });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    ['password', 'passwordConfirmation'],
    (error) => {
      if (!(error instanceof ApiError) || error.code !== 'INVALID_RESET_TOKEN') return false;
      setInvalid(true);
      setFocusInvalid(true);
      return true;
    },
  );

  useEffect(() => {
    if (focusInvalid) invalidAlert.current?.focus();
  }, [focusInvalid]);

  const onSubmit = handleSubmit(
    (values) =>
      run(async () => {
        if (!token) return;
        await confirmPasswordReset(token, values);
        if (sessionToken()) endSession('signed-out');
        show({ message: t('reset.done'), tone: 'success' });
        await go(localize('/login'), { replace: true });
      }),
    shake,
  );

  return (
    <AuthScreen art="reset" title={t('nav:pages.resetPassword')} subtitle={t('reset.subtitle')}>
      {invalid ? (
        <div ref={invalidAlert} tabIndex={-1} className="focus-visible:outline-none">
          <FormAlert>
            <span>
              <Trans
                t={t}
                i18nKey="reset.invalid"
                components={{ request: <AuthLink to="/esqueci-senha" /> }}
              />
            </span>
          </FormAlert>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(event) => void onSubmit(event)}
          className={cx('flex flex-col gap-5 [--reveal-gap:--spacing(5)]', staggerChildren('enter', 4))}
        >
          <NewPasswordFields
            password={register('password')}
            confirmation={register('passwordConfirmation')}
            errors={{
              password: errors.password?.message,
              confirmation: errors.passwordConfirmation?.message,
            }}
          />
          <Reveal value={alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
          <AuthSubmit ref={submitRef} loading={isSubmitting}>
            {t('reset.submit')}
          </AuthSubmit>
        </form>
      )}
    </AuthScreen>
  );
}
