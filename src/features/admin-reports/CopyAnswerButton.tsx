import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuCopy } from 'react-icons/lu';
import type { AssistantMessage } from '@components/assistant/assistant-types';
import { messageText } from '@components/assistant/cards/card-text';
import { Button, useToast } from '@components/ui';

const COPIED_MS = 2000;

export function CopyAnswerButton({ message }: { message: AssistantMessage }) {
  const { t } = useTranslation('assistant');
  const { show } = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(messageText(message));
      setCopied(true);
      show({ tone: 'success', message: t('reports.copied') });
    } catch {
      show({ tone: 'danger', message: t('reports.copyFailed') });
    }
  };

  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={t('reports.copyLabel')}
      icon={copied ? <LuCheck /> : <LuCopy />}
      className="text-text-secondary -ms-2 self-start"
      onClick={() => void copy()}
    >
      {t('reports.copy')}
    </Button>
  );
}
