import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@components/ui';
import { useLeaveSignal } from '@hooks/useLeaveSignal';
import { errorMessage } from '@lib/messages/errors';
import { saveFile } from '@lib/save-file';
import { documentsApi, type ClinicalDocument } from './documents-api';
import { documentMessages } from './issue-form';

export type DocumentViewer = 'doctor' | 'patient';

export function useDocumentDownload(viewer: DocumentViewer) {
  const { t } = useTranslation('documents');
  const { show } = useToast();
  const leaving = useLeaveSignal();
  const download = useMutation({
    mutationFn: ({ id }: ClinicalDocument) =>
      (viewer === 'doctor' ? documentsApi.doctorPdf : documentsApi.patientPdf)(id, leaving.current.signal),
    onSuccess: (file, { kind, verificationCode }) =>
      saveFile(file, t(`files.${kind}`, { code: verificationCode })),
    onError: (error) => {
      if (!leaving.current.signal.aborted)
        show({ tone: 'danger', message: errorMessage(error, documentMessages()) });
    },
  });
  return {
    download: (document: ClinicalDocument) => download.mutate(document),
    pendingId: download.isPending ? download.variables.id : null,
  };
}
