import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FormAlert, Reveal } from '@components/ui';
import { cx } from '@lib/cx';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { authStagger } from './auth-motion';
import { emailLinkSchema, type EmailLinkValues } from './auth-schemas';
import { AuthSubmit } from './AuthSubmit';
import { EmailInput } from './EmailInput';
import type { EmailLink, SendEmailLink } from './useEmailLink';
import { useShake } from './useShake';

export interface EmailLinkFormProps {
  link: EmailLink;
  send: SendEmailLink;
  submitLabel: string;
}

export function EmailLinkForm({ link, send, submitLabel }: EmailLinkFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<EmailLinkValues>({
    resolver: zodResolver(emailLinkSchema),
    defaultValues: { email: '' },
  });
  const { alert, run } = useFormSubmit({ getErrors, setError, trigger }, ['email']);
  const [submitRef, shake] = useShake();

  const onSubmit = handleSubmit(
    (values) =>
      run(async () => {
        await send(values);
        link.sent(values.email);
      }),
    shake,
  );

  if (!link.form.mounted) return null;

  return (
    <form
      noValidate
      inert={link.form.leaving}
      onSubmit={(event) => void onSubmit(event)}
      className={cx('flex flex-col gap-5 [--reveal-gap:--spacing(5)]', authStagger(link.form.leaving, 4))}
    >
      <EmailInput autoComplete="username" error={errors.email?.message} {...register('email')} />
      <Reveal value={!link.sentTo && alert}>{(message) => <FormAlert>{message}</FormAlert>}</Reveal>
      <AuthSubmit ref={submitRef} loading={isSubmitting} done={link.sentTo !== null}>
        {submitLabel}
      </AuthSubmit>
    </form>
  );
}
