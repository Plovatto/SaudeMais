import { useCallback, useState } from 'react';
import { useCooldown } from '@hooks/useCooldown';
import { usePresence } from '@hooks/usePresence';
import type { EmailLinkValues } from './auth-schemas';

export type SendEmailLink = (values: EmailLinkValues) => Promise<unknown>;

export const CHECK_EMAIL_TITLE = 'Confira seu e-mail';

export const RESEND_SECONDS = 60;
const FORM_EXIT_MS = 240;

export function useEmailLink() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const { remaining: wait, start: startWait } = useCooldown(RESEND_SECONDS);
  const form = usePresence(sentTo === null, FORM_EXIT_MS);

  const sent = useCallback(
    (email: string) => {
      setSentTo(email);
      setEdited(false);
      startWait();
    },
    [startWait],
  );

  const edit = useCallback(() => {
    setSentTo(null);
    setEdited(true);
  }, []);

  return { sentTo, confirmed: sentTo !== null && !form.mounted, form, wait, startWait, sent, edit, edited };
}

export type EmailLink = ReturnType<typeof useEmailLink>;
