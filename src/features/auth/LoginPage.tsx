import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { PAGE_TITLE_ID } from '@components/layout/PageTitle';
import { Checkbox, FormAlert, PasswordInput, Reveal, staggerChildren } from '@components/ui';
import { homeFor, ROLE_SELECT_PATH } from '@lib/auth/return-to';
import { acknowledgeSessionEnd, startSession } from '@lib/auth/session';
import { sessionQuery } from '@lib/auth/useSession';
import { track } from '@lib/analytics';
import { cx } from '@lib/cx';
import { motionAllowed } from '@lib/motion';
import { applyApiErrors } from '@lib/form-errors';
import { login } from './auth-api';
import { loginSchema, type LoginValues } from './auth-schemas';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthSubmit } from './AuthSubmit';
import { useShake } from './useShake';
import { endAuthLeave, leaveAuth } from './auth-leave';
import { AuthLink } from './AuthFooterLink';
import { AuthScreen } from './AuthScreen';
import { ExampleAccounts } from './ExampleAccounts';
import { EmailInput } from './EmailInput';
import { useTypeFill } from './useTypeFill';

const DONE_MS = 360;

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const { state } = useLocation() as { state: { email?: string; expired?: boolean } | null };
  const [alert, setAlert] = useState<string | null>(
    state?.expired ? 'Sua sessão expirou. Entre novamente.' : null,
  );
  const { pathname, search } = useLocation();
  useEffect(() => {
    acknowledgeSessionEnd();
    if (state?.expired) void navigate({ pathname, search }, { replace: true, state: null });
  }, [state, pathname, search, navigate]);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: state?.email ?? '', password: '', remember: false },
  });

  const email = useWatch({ control, name: 'email' });
  const [done, setDone] = useState(false);
  const [submitRef, shake] = useShake();
  const { fill, filling } = useTypeFill();

  const onSubmit = handleSubmit(async (values) => {
    setAlert(null);
    try {
      const session = await login(values);
      const home = homeFor(session.user.roles, params.get('returnTo'));
      if (motionAllowed()) {
        setDone(true);
        await new Promise((resolve) => setTimeout(resolve, DONE_MS));
        await leaveAuth(home === ROLE_SELECT_PATH ? 'page' : 'app');
      }
      startSession(session.token, values.remember);
      track('login');
      queryClient.setQueryData(sessionQuery.queryKey, {
        birthDate: null,
        passwordChangedAt: null,
        ...session.user,
      });
      void queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey });
      await navigate(home, {
        replace: true,
        viewTransition: true,
      });
    } catch (error) {
      setDone(false);
      setAlert(applyApiErrors(error, setError, ['email', 'password']));
    } finally {
      endAuthLeave();
    }
  }, shake);

  return (
    <AuthScreen
      art={{
        title: 'Sua saúde, seus horários, em um só lugar.',
        text: 'Agende consultas, acompanhe exames e receba os resultados sem sair de casa.',
      }}
      title="Entrar"
      subtitle="Use seu e-mail e senha da clínica."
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
          <PasswordInput label="Senha" error={errors.password?.message} {...register('password')} />
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <Checkbox label="Lembrar de mim" {...register('remember')} />
            <AuthLink to="/esqueci-senha" className="text-[0.8125rem]">
              Esqueci a senha
            </AuthLink>
          </div>
        </div>
        <Reveal value={alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
        <AuthSubmit ref={submitRef} loading={isSubmitting} done={done} className="mt-3">
          Entrar
        </AuthSubmit>
        <AuthFooterLink question="Não tem conta?" label="Cadastre-se" to="/cadastro" />
      </form>
    </AuthScreen>
  );
}
