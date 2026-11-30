import { useState } from 'react';
import type { AssistantScope } from '@components/assistant/assistant-types';
import { useAssistantState } from '@components/assistant/useAssistant';
import { env } from '@config/env';
import { useMediaQuery } from '@hooks/useMediaQuery';
import { useStoredFlag } from '@hooks/useStoredFlag';

export const REPORTS_SCOPE: AssistantScope = { mode: 'reports', role: 'admin' };

export const REPORTS_ASSISTANT_ID = 'pergunte-aos-dados';

export const DOCK_QUERY = '(min-width: 80rem)';

export const DOCK_STORAGE_KEY = 'saudemais:v1:reports-assistant';

export function useReportsAssistant() {
  const state = useAssistantState(REPORTS_SCOPE, env.assistant);
  const docked = useMediaQuery(DOCK_QUERY);
  const [dockOpen, setDockOpen] = useStoredFlag(DOCK_STORAGE_KEY, true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const available = env.assistant && state.data?.enabled === true;
  return {
    available,
    docked,
    open: available && (docked ? dockOpen : sheetOpen),
    setOpen: docked ? setDockOpen : setSheetOpen,
  };
}

export type ReportsAssistantControl = ReturnType<typeof useReportsAssistant>;
