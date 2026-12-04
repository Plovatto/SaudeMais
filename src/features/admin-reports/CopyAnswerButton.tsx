import { useTranslation } from 'react-i18next';
import { LuCheck, LuCopy } from 'react-icons/lu';
import type { AssistantMessage } from '@components/assistant/assistant-types';
import { messageText } from '@components/assistant/cards/card-text';
import { Button, useToast } from '@components/ui';
import { useCopy } from '@hooks/useCopy';

const COPIED_MS = 2000;

export function CopyAnswerButton({ message }: { message: AssistantMessage }) {
  const { t } = useTranslation('assistant');
  const { show } = useToast();
  const { copied, copy } = useCopy(COPIED_MS);

  const copyAnswer = async () => {
    const ok = await copy(messageText(message));
    show(
      ok
        ? { tone: 'success', message: t('reports.copied') }
        : { tone: 'danger', message: t('reports.copyFailed') },
    );
  };

  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={t('reports.copyLabel')}
      icon={copied ? <LuCheck /> : <LuCopy />}
      className="text-text-secondary -ms-2 self-start"
      onClick={() => void copyAnswer()}
    >
      {t('reports.copy')}
    </Button>
  );
}
