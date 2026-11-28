import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { NewPasswordFields } from '@components/forms/NewPasswordFields';
import { FormAlert, Reveal, staggerChildren, useToast } from '@components/ui';
import { cx } from '@lib/cx';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { ApiError } from '@lib/api/api-error';
import { endSession, sessionToken } from '@lib/auth/session';
import { confirmPasswordReset } from './auth-api';
import { resetPasswordSchema, type ResetPasswordValues } from './auth-schemas';
import { useAuthNavigate } from './auth-leave';
import { AuthLink } from './AuthFooterLink';
import { AuthSubmit } from './AuthSubmit';
import { useShake } from './useShake';
import { AuthScreen } from './AuthScreen';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function tokenFrom(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token');
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const go = useAuthNavigate();
  const [submitRef, shake] = useShake();
  const { show } = useToast();
  const { pathname, search, hash } = useLocation();
  const [token] = useState(() => tokenFrom(hash));
  const [invalid, setInvalid] = useState(token === null);
  const [focusInvalid, setFocusInvalid] = useState(false);
  const invalidAlert = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', passwordConfirmation: '' },
  });
  const { alert, run } = useFormSubmit(setError, ['password', 'passwordConfirmation'], (error) => {
    if (!(error instanceof ApiError) || error.code !== 'INVALID_RESET_TOKEN') return false;
    setInvalid(true);
    setFocusInvalid(true);
    return true;
  });

  useEffect(() => {
    if (hash) void navigate({ pathname, search }, { replace: true });
  }, [hash, pathname, search, navigate]);

  useEffect(() => {
    if (focusInvalid) invalidAlert.current?.focus();
  }, [focusInvalid]);

  const onSubmit = handleSubmit(
    (values) =>
      run(async () => {
        if (!token) return;
        await confirmPasswordReset(token, values);
        if (sessionToken()) endSession('signed-out');
        show({ message: 'Senha redefinida. Entre com a nova senha.', tone: 'success' });
        await go('/login', { replace: true });
      }),
    shake,
  );

  return (
    <AuthScreen
      art={{
        title: 'Uma senha nova, um acesso seguro.',
        text: 'Escolha uma senha que você não use em outros sites.',
      }}
      title="Criar nova senha"
      subtitle="Escolha uma senha nova para a sua conta."
    >
      {invalid ? (
        <div ref={invalidAlert} tabIndex={-1} className="focus-visible:outline-none">
          <FormAlert>
            <span>
              Este link é inválido ou já venceu. <AuthLink to="/esqueci-senha">Peça um novo link</AuthLink>.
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
            Salvar nova senha
          </AuthSubmit>
        </form>
      )}
    </AuthScreen>
  );
}
