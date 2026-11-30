import { useTranslation } from 'react-i18next';
import { LuSquarePen } from 'react-icons/lu';
import { IconButton } from '@components/ui';
import type { AssistantConversation } from './useAssistant';

export interface NewConversationButtonProps {
  conversation: AssistantConversation;
  onReset?: () => void;
}

export function NewConversationButton({ conversation, onReset }: NewConversationButtonProps) {
  const { t } = useTranslation('assistant');
  const empty = (conversation.state.data?.messages.length ?? 0) === 0;
  return (
    <IconButton
      label={t('header.newConversation')}
      icon={<LuSquarePen />}
      disabled={
        empty || conversation.resetting || conversation.sending || conversation.resolving !== undefined
      }
      onClick={() => {
        conversation.reset();
        onReset?.();
      }}
    />
  );
}
