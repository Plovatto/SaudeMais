import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { LuPencil, LuPhone, LuUser } from 'react-icons/lu';
import { IdentityFields } from '@components/forms/IdentityFields';
import { NewPasswordFields } from '@components/forms/NewPasswordFields';
import { Button, Checkbox, FormAlert, Input, Reveal, TextLink } from '@components/ui';
import { cx } from '@lib/cx';
import { hasIncompleteDate } from '@lib/form-errors';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { track } from '@lib/analytics';
import { register as createAccount } from './auth-api';
import { registerSchema, type RegisterBody, type RegisterValues } from './auth-schemas';
import { authStagger } from './auth-motion';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthSubmit } from './AuthSubmit';
import { useShake } from './useShake';
import { AuthScreen } from './AuthScreen';
import { EmailInput } from './EmailInput';
import { EmailSent } from './EmailSent';
import { useEmailLink } from './useEmailLink';

const apiFields = [
  'fullName',
  'email',
  'phone',
  'cpf',
  'sex',
  'birthDate',
  'password',
  'passwordConfirmation',
  'acceptTerms',
] as const;

const IDENTITY_NAMES = { cpf: 'cpf', sex: 'sex', birthDate: 'birthDate' } as const;

export function RegisterPage() {
  const { t } = useTranslation(['auth', 'common', 'nav']);
  const [submitRef, shake] = useShake();
  const link = useEmailLink();
  const localize = useLocalizedPath();
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    setFocus,
    getValues,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues, unknown, RegisterBody>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      cpf: '',
      sex: '',
      birthDate: '',
      password: '',
      passwordConfirmation: '',
      acceptTerms: false,
    },
  });
  const { alert, run, setLocalError } = useFormSubmit({ getErrors, setError, trigger }, apiFields);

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
      art="register"
      title={link.confirmed ? t('checkEmail') : t('nav:pages.register')}
      subtitle={t(link.confirmed ? 'register.confirmSubtitle' : 'register.subtitle')}
      wide
    >
      <EmailSent
        link={link}
        send={() => createAccount(registerSchema.parse(getValues()))}
        actions={
          <Button variant="ghost" size="lg" fullWidth icon={<LuPencil />} onClick={link.edit}>
            {t('register.fixEmail')}
          </Button>
        }
      >
        {t('register.sent')}
      </EmailSent>
      {link.form.mounted && (
        <form
          noValidate
          inert={link.form.leaving}
          onSubmit={(event) => {
            if (hasIncompleteDate(event.currentTarget, 'birthDate')) {
              event.preventDefault();
              setLocalError('birthDate', 'identity:validation.incompleteBirthDate', { shouldFocus: true });
              shake();
              return;
            }
            void onSubmit(event);
          }}
          className={cx(
            'flex flex-col gap-4 xl:grid xl:grid-cols-2 xl:gap-x-4',
            authStagger(link.form.leaving, 4),
          )}
        >
          <Input
            label={t('common:fields.fullName')}
            className="xl:col-span-2"
            autoComplete="name"
            placeholder={t('common:fields.fullNamePlaceholder')}
            icon={<LuUser />}
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <EmailInput error={errors.email?.message} {...register('email')} />
          <Input
            label={t('common:fields.phone')}
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder={t('common:fields.phonePlaceholder')}
            labelNote={t('common:status.optional')}
            icon={<LuPhone />}
            error={errors.phone?.message}
            {...register('phone')}
          />
          <IdentityFields
            form={{ register, control }}
            names={IDENTITY_NAMES}
            errors={{ cpf: errors.cpf?.message, birthDate: errors.birthDate?.message }}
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
                <Trans
                  t={t}
                  i18nKey="register.acceptTerms"
                  components={{
                    terms: <TextLink to={localize('/termos')} newTab />,
                    privacy: <TextLink to={localize('/privacidade')} newTab />,
                  }}
                />
              }
              error={errors.acceptTerms?.message}
              {...register('acceptTerms')}
            />
            <Reveal value={alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
            <AuthSubmit ref={submitRef} loading={isSubmitting} done={link.sentTo !== null} className="mt-3">
              {t('register.submit')}
            </AuthSubmit>
            <AuthFooterLink question={t('register.haveAccount')} label={t('signIn')} to="/login" />
          </div>
        </form>
      )}
    </AuthScreen>
  );
}
