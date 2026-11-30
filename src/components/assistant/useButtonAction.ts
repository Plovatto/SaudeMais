import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { documentsApi } from '@components/clinical-documents/documents-api';
import { examResultPdf } from '@components/exam-results/exam-result-pdf';
import { useToast } from '@components/ui';
import type { Role } from '@constants/areas';
import { useLeaveSignal } from '@hooks/useLeaveSignal';
import { errorMessage } from '@lib/messages/errors';
import { saveFile } from '@lib/save-file';
import { screenUrl } from './assistant-screens';
import type { AssistantAction, AssistantPeriod } from './assistant-types';

type DownloadAction = Extract<AssistantAction, { type: 'download' }>;

export interface ButtonActionOptions {
  role: Role;
  onPrompt: (text: string) => void;
  onNavigate?: () => void;
  onApplyPeriod?: (period: AssistantPeriod) => void;
}

const FILE_ID_LENGTH = 8;

export function useButtonAction({ role, onPrompt, onNavigate, onApplyPeriod }: ButtonActionOptions) {
  const { t } = useTranslation('assistant');
  const navigate = useNavigate();
  const { show } = useToast();
  const leaving = useLeaveSignal();

  const download = useMutation({
    mutationFn: ({ resource, id }: DownloadAction) => {
      const signal = leaving.current.signal;
      if (resource === 'exam-result') return examResultPdf(id, signal);
      return (role === 'doctor' ? documentsApi.doctorPdf : documentsApi.patientPdf)(id, signal);
    },
    onSuccess: (file, { resource, id }) =>
      saveFile(file, t(`files.${resource}`, { id: id.slice(0, FILE_ID_LENGTH) })),
    onError: (error) => {
      if (!leaving.current.signal.aborted) show({ tone: 'danger', message: errorMessage(error) });
    },
  });

  const run = (action: AssistantAction) => {
    switch (action.type) {
      case 'navigate': {
        const url = screenUrl(action.screen, action.params, role);
        if (url === undefined) return;
        void navigate(url);
        onNavigate?.();
        return;
      }
      case 'download':
        download.mutate(action);
        return;
      case 'prompt':
        onPrompt(action.text);
        return;
      case 'apply-period':
        onApplyPeriod?.({ from: action.from, to: action.to });
    }
  };

  const downloading = download.isPending ? download.variables : undefined;
  return {
    run,
    isBusy: (action: AssistantAction) =>
      action.type === 'download' && downloading?.id === action.id && downloading.resource === action.resource,
  };
}

export type ButtonActionHandler = ReturnType<typeof useButtonAction>;
