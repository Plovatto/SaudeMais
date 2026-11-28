import { requestPasswordReset } from './auth-api';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthScreen } from './AuthScreen';
import { EmailLinkForm } from './EmailLinkForm';
import { EmailSent } from './EmailSent';
import { CHECK_EMAIL_TITLE, useEmailLink } from './useEmailLink';

export function ForgotPasswordPage() {
  const link = useEmailLink();

  return (
    <AuthScreen
      art={{
        title: 'Acontece com todo mundo.',
        text: 'Enviamos um link seguro para o seu e-mail e você cria uma nova senha em instantes.',
      }}
      title={link.confirmed ? CHECK_EMAIL_TITLE : 'Esqueceu a senha?'}
      subtitle={
        link.confirmed
          ? 'O link para criar uma nova senha vale por 30 minutos.'
          : 'Informe seu e-mail e enviaremos um link para criar uma nova senha.'
      }
    >
      <EmailSent link={link} send={requestPasswordReset}>
        Se houver uma conta com este e-mail, enviamos um link para criar uma nova senha. Não chegou em alguns
        minutos? Confira a caixa de spam ou tente outro e-mail que você possa ter usado.
      </EmailSent>
      <EmailLinkForm link={link} send={requestPasswordReset} submitLabel="Enviar link" />
      <AuthFooterLink question="Lembrou a senha?" label="Voltar ao login" to="/login" />
    </AuthScreen>
  );
}
