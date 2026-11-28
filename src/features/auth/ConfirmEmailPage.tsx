import { useCallback, useEffect, useRef, useState } from 'react';
import { FormAlert, Spinner, SuccessCheck, useToast } from '@components/ui';
import { ApiError } from '@lib/api/api-error';
import { errorMessage, messageFor } from '@lib/messages/errors.pt-BR';
import { resendVerification, verifyEmail } from './auth-api';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthScreen } from './AuthScreen';
import { AuthSubmit } from './AuthSubmit';
import { EmailLinkForm } from './EmailLinkForm';
import { EmailSent } from './EmailSent';
import { CHECK_EMAIL_TITLE, useEmailLink } from './useEmailLink';
import { useHashToken } from './useHashToken';
import { useSignIn } from './useSignIn';

const INVALID_CODE = 'INVALID_VERIFICATION_TOKEN';

type Status = { kind: 'verifying' } | { kind: 'invalid' } | { kind: 'failed'; message: string };

const titles: Record<Status['kind'], string> = {
  verifying: 'Confirmando seu e-mail',
  invalid: 'Confirmar e-mail',
  failed: 'Não foi possível confirmar',
};

export function ConfirmEmailPage() {
  const token = useHashToken();
  const { show } = useToast();
  const { done, signIn } = useSignIn();
  const link = useEmailLink();
  const [status, setStatus] = useState<Status>(token ? { kind: 'verifying' } : { kind: 'invalid' });
  const started = useRef(false);

  const verify = useCallback(async () => {
    if (!token) return;
    try {
      await signIn(await verifyEmail(token), false);
      show({ message: 'E-mail confirmado. Boas-vindas!', tone: 'success' });
    } catch (error) {
      setStatus(
        error instanceof ApiError && error.code === INVALID_CODE
          ? { kind: 'invalid' }
          : { kind: 'failed', message: errorMessage(error) },
      );
    }
  }, [token, signIn, show]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void verify();
  }, [verify]);

  const retry = () => {
    setStatus({ kind: 'verifying' });
    void verify();
  };

  return (
    <AuthScreen
      art={{
        title: 'Falta pouco para a sua conta ficar pronta.',
        text: 'Confirmando o e-mail, você já pode agendar consultas e exames.',
      }}
      title={link.confirmed ? CHECK_EMAIL_TITLE : titles[status.kind]}
      subtitle={
        status.kind === 'invalid'
          ? link.confirmed
            ? 'Abra o novo link para ativar a sua conta.'
            : 'Informe seu e-mail e enviaremos um novo link de confirmação.'
          : 'Assim que o e-mail for confirmado, você entra na sua conta.'
      }
    >
      {status.kind === 'verifying' && (
        <div role="status" className="text-text-secondary flex items-center gap-3 text-sm">
          {done ? (
            <SuccessCheck label="E-mail confirmado" className="size-14" />
          ) : (
            <>
              <Spinner className="text-role-text size-5" />
              Confirmando seu e-mail…
            </>
          )}
        </div>
      )}
      {status.kind === 'failed' && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            retry();
          }}
          className="flex flex-col gap-5"
        >
          <FormAlert>{status.message}</FormAlert>
          <AuthSubmit>Tentar de novo</AuthSubmit>
        </form>
      )}
      {status.kind === 'invalid' && (
        <>
          {!link.sentTo && <FormAlert>{messageFor(INVALID_CODE)}</FormAlert>}
          <EmailSent link={link} send={resendVerification}>
            Se houver um cadastro aguardando confirmação com este e-mail, enviamos um novo link. Não chegou em
            alguns minutos? Confira a caixa de spam.
          </EmailSent>
          <EmailLinkForm link={link} send={resendVerification} submitLabel="Enviar novo link" />
          <AuthFooterLink question="Já confirmou o e-mail?" label="Entrar" to="/login" />
        </>
      )}
    </AuthScreen>
  );
}
