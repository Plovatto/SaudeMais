import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuSend } from 'react-icons/lu';
import { Button, FormAlert, Reveal, staggerChildren, SuccessCheck, useToast } from '@components/ui';
import { ApiError } from '@lib/api/api-error';
import { cx } from '@lib/cx';
import { errorMessage } from '@lib/messages/errors';
import type { EmailLink, SendEmailLink } from './useEmailLink';

export interface EmailSentProps {
  link: EmailLink;
  send: SendEmailLink;
  children: ReactNode;
  actions?: ReactNode;
}

export function EmailSent({ link, send, children, actions }: EmailSentProps) {
  const { t } = useTranslation('auth');
  const { show } = useToast();
  const [resending, setResending] = useState(false);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const shown = link.confirmed ? link.sentTo : null;

  const resend = async () => {
    if (!shown) return;
    setResending(true);
    setFailure(null);
    try {
      await send({ email: shown });
      link.startWait();
      show({ message: t('emailSent.resent'), tone: 'success' });
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) link.startWait();
      setFailure({ error });
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <div
        role="status"
        className={cx('flex flex-col items-start gap-4 empty:absolute', staggerChildren('enter'))}
      >
        {shown && (
          <span className="relative isolate">
            <span
              aria-hidden
              className="border-success motion-safe:animate-ring-once absolute inset-0 -z-10 rounded-full border-2 opacity-0"
            />
            <SuccessCheck label={t('emailSent.label')} className="size-14" />
          </span>
        )}
        {shown && (
          <div className="flex flex-col gap-1.5 text-sm">
            <p className="text-text font-semibold break-all">{shown}</p>
            <p className="text-text-secondary">{children}</p>
          </div>
        )}
      </div>
      {shown && (
        <div className={cx('flex flex-col gap-4 [--reveal-gap:--spacing(4)]', staggerChildren('enter', 2))}>
          <Reveal value={failure && errorMessage(failure.error)}>
            {(message) => <FormAlert>{message}</FormAlert>}
          </Reveal>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            icon={<LuSend />}
            loading={resending}
            disabled={link.wait > 0}
            onClick={() => void resend()}
          >
            {link.wait > 0 ? t('emailSent.resendIn', { seconds: link.wait }) : t('emailSent.resend')}
          </Button>
          {actions}
        </div>
      )}
    </>
  );
}
