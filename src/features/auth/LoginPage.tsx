import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { PAGE_TITLE_ID } from '@components/layout/PageTitle';
import { Checkbox, FormAlert, PasswordInput, Reveal, staggerChildren } from '@components/ui';
import { acknowledgeSessionEnd } from '@lib/auth/session';
import { cx } from '@lib/cx';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { motionAllowed } from '@lib/motion';
import { login } from './auth-api';
import { loginSchema, type LoginValues } from './auth-schemas';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthSubmit } from './AuthSubmit';
import { useShake } from './useShake';
import { AuthLink } from './AuthFooterLink';
import { AuthScreen } from './AuthScreen';
import { ExampleAccounts } from './ExampleAccounts';
import { EmailInput } from './EmailInput';
import { useSignIn } from './useSignIn';
import { useTypeFill } from './useTypeFill';

export function LoginPage() {
  const { t } = useTranslation(['auth', 'common', 'nav']);
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { email?: string; expired?: boolean } | null };
  const [expired, setExpired] = useState(Boolean(state?.expired));
  const { pathname, search } = useLocation();
  useEffect(() => {
    acknowledgeSessionEnd();
    if (state?.expired) void navigate({ pathname, search }, { replace: true, state: null });
  }, [state, pathname, search, navigate]);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: state?.email ?? '', password: '', remember: false },
  });

  const email = useWatch({ control, name: 'email' });
  const { done, signIn } = useSignIn();
  const [submitRef, shake] = useShake();
  const { fill, filling } = useTypeFill();

  const { alert: submitAlert, run } = useFormSubmit({ getErrors, setError, trigger }, ['email', 'password']);
  const alert = submitAlert ?? (expired ? t('login.expired') : null);

  const onSubmit = handleSubmit(async (values) => {
    setExpired(false);
    await run(async () => signIn(await login(values), values.remember));
  }, shake);

  return (
    <AuthScreen
      art="login"
      title={t('nav:pages.login')}
      subtitle={t('login.subtitle')}
      footer={
        <ExampleAccounts
          selected={email}
          onFill={(account) => {
            document
              .getElementById(PAGE_TITLE_ID)
              ?.scrollIntoView({ block: 'nearest', behavior: motionAllowed() ? 'smooth' : 'auto' });
            fill([
              {
                text: account.email,
                write: (value, done) => setValue('email', value, { shouldValidate: done }),
              },
              {
                text: account.password,
                write: (value, done) => setValue('password', value, { shouldValidate: done }),
              },
            ]);
          }}
        />
      }
    >
      <form
        noValidate
        aria-labelledby={PAGE_TITLE_ID}
        onSubmit={(event) => void onSubmit(event)}
        data-filling={filling || undefined}
        className={cx(
          'flex flex-col gap-4 [--reveal-gap:--spacing(4)]',
          'data-filling:[&_div:has(>input:not([type=checkbox]))]:motion-safe:animate-fill-glow',
          staggerChildren('enter', 4),
        )}
      >
        <EmailInput autoComplete="username" error={errors.email?.message} {...register('email')} />
        <div className="flex flex-col gap-1">
          <PasswordInput
            label={t('common:fields.password')}
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <Checkbox label={t('login.remember')} {...register('remember')} />
            <AuthLink to="/esqueci-senha" className="text-[0.8125rem]">
              {t('login.forgot')}
            </AuthLink>
          </div>
        </div>
        <Reveal value={alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
        <AuthSubmit ref={submitRef} loading={isSubmitting} done={done} className="mt-3">
          {t('signIn')}
        </AuthSubmit>
        <AuthFooterLink question={t('login.noAccount')} label={t('login.signUp')} to="/cadastro" />
      </form>
    </AuthScreen>
  );
}
