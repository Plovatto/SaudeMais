import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { LuSend } from 'react-icons/lu';
import { Button, FormAlert, Reveal, staggerChildren, SuccessCheck, useToast } from '@components/ui';
import { cx } from '@lib/cx';
import { useCooldown } from '@hooks/useCooldown';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { usePresence } from '@hooks/usePresence';
import { requestPasswordReset } from './auth-api';
import { forgotPasswordSchema, type ForgotPasswordValues } from './auth-schemas';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthSubmit } from './AuthSubmit';
import { useShake } from './useShake';
import { AuthScreen } from './AuthScreen';
import { EmailInput } from './EmailInput';

const RESEND_SECONDS = 30;
const FORM_EXIT_MS = 240;

export function ForgotPasswordPage() {
  const { show } = useToast();
  const { remaining: wait, start: startWait } = useCooldown(RESEND_SECONDS);
  const [resending, setResending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const confirmation = useRef<HTMLParagraphElement>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const { alert, run } = useFormSubmit(setError, ['email']);
  const [submitRef, shake] = useShake();
  const form = usePresence(!sentTo, FORM_EXIT_MS);
  const confirmed = sentTo !== null && !form.mounted;

  useEffect(() => {
    if (confirmed) confirmation.current?.focus();
  }, [confirmed]);

  const onSubmit = handleSubmit(
    (values) =>
      run(async () => {
        await requestPasswordReset(values);
        setSentTo(values.email);
        startWait();
      }),
    shake,
  );

  const resend = async () => {
    if (!sentTo) return;
    setResending(true);
    await run(async () => {
      await requestPasswordReset({ email: sentTo });
      startWait();
      show({ message: 'Link reenviado.', tone: 'success' });
    });
    setResending(false);
  };

  return (
    <AuthScreen
      art={{
        title: 'Acontece com todo mundo.',
        text: 'Enviamos um link seguro para o seu e-mail e você cria uma nova senha em instantes.',
      }}
      title="Esqueceu a senha?"
      subtitle="Informe seu e-mail e enviaremos um link para criar uma nova senha."
    >
      <div
        role="status"
        className={cx('flex flex-col items-start gap-4 empty:absolute', staggerChildren('enter'))}
      >
        {confirmed && (
          <span className="relative isolate">
            <span
              aria-hidden
              className="border-success motion-safe:animate-ring-once absolute inset-0 -z-10 rounded-full border-2 opacity-0"
            />
            <SuccessCheck label="E-mail enviado" className="size-14" />
          </span>
        )}
        {confirmed && (
          <p ref={confirmation} tabIndex={-1} className="text-text text-sm focus-visible:outline-none">
            Enviamos para <strong className="break-all">{sentTo}</strong> um link para criar uma nova senha. O
            link vale por 30 minutos. Confira também a caixa de spam.
          </p>
        )}
      </div>
      {confirmed && (
        <div className={cx('flex flex-col gap-4 [--reveal-gap:--spacing(4)]', staggerChildren('enter', 2))}>
          <Reveal value={alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            icon={<LuSend />}
            loading={resending}
            disabled={wait > 0}
            onClick={() => void resend()}
          >
            {wait > 0 ? `Reenviar e-mail em ${wait}s` : 'Reenviar e-mail'}
          </Button>
        </div>
      )}
      {form.mounted && (
        <form
          noValidate
          inert={form.leaving}
          onSubmit={(event) => void onSubmit(event)}
          className={cx(
            'flex flex-col gap-5 [--reveal-gap:--spacing(5)]',
            form.leaving
              ? cx(staggerChildren('leave'), '[--stagger-step:24ms]')
              : staggerChildren('enter', 4),
          )}
        >
          <EmailInput autoComplete="username" error={errors.email?.message} {...register('email')} />
          <Reveal value={!sentTo && alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
          <AuthSubmit ref={submitRef} loading={isSubmitting} done={sentTo !== null}>
            Enviar link
          </AuthSubmit>
        </form>
      )}
      <AuthFooterLink question="Lembrou a senha?" label="Voltar ao login" to="/login" />
    </AuthScreen>
  );
}
