import { createContext, useContext } from 'react';
import type { AssistantAction } from '../assistant-types';
import type { Decision } from '../useAssistant';

export interface CardActions {
  run: (action: AssistantAction) => void;
  isBusy: (action: AssistantAction) => boolean;
  resolve: (actionId: string, decision: Decision) => void;
  resolving: { id: string; decision: Decision } | undefined;
  locked: boolean;
}

export const CardActionsContext = createContext<CardActions | null>(null);

export function useCardActions(): CardActions {
  const actions = useContext(CardActionsContext);
  if (!actions) throw new Error('useCardActions needs a CardActionsContext provider');
  return actions;
}
