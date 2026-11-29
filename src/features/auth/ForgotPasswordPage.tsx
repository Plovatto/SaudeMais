import { useTranslation } from 'react-i18next';
import { requestPasswordReset } from './auth-api';
import { AuthFooterLink } from './AuthFooterLink';
import { AuthScreen } from './AuthScreen';
import { EmailLinkForm } from './EmailLinkForm';
import { EmailSent } from './EmailSent';
import { useEmailLink } from './useEmailLink';

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const link = useEmailLink();

  return (
    <AuthScreen
      art="forgot"
      title={t(link.confirmed ? 'checkEmail' : 'forgot.title')}
      subtitle={t(link.confirmed ? 'forgot.confirmSubtitle' : 'forgot.subtitle')}
    >
      <EmailSent link={link} send={requestPasswordReset}>
        {t('forgot.sent')}
      </EmailSent>
      <EmailLinkForm link={link} send={requestPasswordReset} submitLabel={t('forgot.submit')} />
      <AuthFooterLink question={t('forgot.remembered')} label={t('backToLogin')} to="/login" />
    </AuthScreen>
  );
}
