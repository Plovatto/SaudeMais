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
      className="-me-2 [&_svg]:size-[19px] [&_svg]:translate-x-px [&_svg]:-translate-y-px"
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
