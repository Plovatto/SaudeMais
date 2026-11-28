import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { LuPencil, LuPhone, LuUser } from 'react-icons/lu';
import { NewPasswordFields } from '@components/forms/NewPasswordFields';
import { Button, Checkbox, FormAlert, Input, Reveal, TextLink } from '@components/ui';
import { cx } from '@lib/cx';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { track } from '@lib/analytics';
import { register as createAccount } from './auth-api';
import { registerSchema, type RegisterValues } from './auth-schemas';
import { authStagger } from './auth-motion';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthSubmit } from './AuthSubmit';
import { useShake } from './useShake';
import { AuthScreen } from './AuthScreen';
import { EmailInput } from './EmailInput';
import { EmailSent } from './EmailSent';
import { CHECK_EMAIL_TITLE, useEmailLink } from './useEmailLink';

const apiFields = ['fullName', 'email', 'phone', 'password', 'passwordConfirmation', 'acceptTerms'] as const;

export function RegisterPage() {
  const [submitRef, shake] = useShake();
  const link = useEmailLink();
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      passwordConfirmation: '',
      acceptTerms: false,
    },
  });
  const { alert, run } = useFormSubmit(setError, apiFields);

  useEffect(() => {
    if (link.edited) setFocus('email');
  }, [link.edited, setFocus]);

  const onSubmit = handleSubmit(
    (values) =>
      run(async () => {
        await createAccount(values);
        track('sign_up');
        link.sent(values.email);
      }),
    shake,
  );

  return (
    <AuthScreen
      art={{
        title: 'Sua conta pronta em poucos minutos.',
        text: 'Cadastre-se para agendar consultas e exames e acompanhar seus resultados.',
      }}
      title={link.confirmed ? CHECK_EMAIL_TITLE : 'Criar conta'}
      subtitle={
        link.confirmed
          ? 'Falta só confirmar o e-mail para ativar a conta.'
          : 'Preencha os dados para se cadastrar.'
      }
      wide
    >
      <EmailSent
        link={link}
        send={() => createAccount(getValues())}
        actions={
          <Button variant="ghost" size="lg" fullWidth icon={<LuPencil />} onClick={link.edit}>
            Corrigir e-mail
          </Button>
        }
      >
        Enviamos um link para este e-mail. Abra o link para ativar sua conta. Não chegou em alguns minutos?
        Confira a caixa de spam.
      </EmailSent>
      {link.form.mounted && (
        <form
          noValidate
          inert={link.form.leaving}
          onSubmit={(event) => void onSubmit(event)}
          className={cx(
            'flex flex-col gap-4 xl:grid xl:grid-cols-2 xl:gap-x-4',
            authStagger(link.form.leaving, 4),
          )}
        >
          <Input
            label="Nome completo"
            className="xl:col-span-2"
            autoComplete="name"
            placeholder="Seu nome completo"
            icon={<LuUser />}
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <EmailInput error={errors.email?.message} {...register('email')} />
          <Input
            label="Telefone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="(99) 99999-9999"
            labelNote="Opcional"
            icon={<LuPhone />}
            error={errors.phone?.message}
            {...register('phone')}
          />
          <NewPasswordFields
            variant="create"
            password={register('password')}
            confirmation={register('passwordConfirmation')}
            errors={{
              password: errors.password?.message,
              confirmation: errors.passwordConfirmation?.message,
            }}
          />
          <div className="flex flex-col gap-5 [--reveal-gap:--spacing(5)] xl:col-span-2">
            <Checkbox
              label={
                <>
                  Aceito os{' '}
                  <TextLink to="/termos" newTab>
                    termos de uso
                  </TextLink>{' '}
                  e a{' '}
                  <TextLink to="/privacidade" newTab>
                    política de privacidade
                  </TextLink>
                </>
              }
              error={errors.acceptTerms?.message}
              {...register('acceptTerms')}
            />
            <Reveal value={alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
            <AuthSubmit ref={submitRef} loading={isSubmitting} done={link.sentTo !== null} className="mt-3">
              Cadastrar-se
            </AuthSubmit>
            <AuthFooterLink question="Já tem conta?" label="Entrar" to="/login" />
          </div>
        </form>
      )}
    </AuthScreen>
  );
}
