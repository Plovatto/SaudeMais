import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { PAGE_TITLE_ID } from '@components/layout/PageTitle';
import { Checkbox, FormAlert, PasswordInput, Reveal, staggerChildren } from '@components/ui';
import { acknowledgeSessionEnd } from '@lib/auth/session';
import { cx } from '@lib/cx';
import { motionAllowed } from '@lib/motion';
import { applyApiErrors } from '@lib/form-errors';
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
  const navigate = useNavigate();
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
  const { done, signIn } = useSignIn();
  const [submitRef, shake] = useShake();
  const { fill, filling } = useTypeFill();

  const onSubmit = handleSubmit(async (values) => {
    setAlert(null);
    try {
      await signIn(await login(values), values.remember);
    } catch (error) {
      setAlert(applyApiErrors(error, setError, ['email', 'password']));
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
