import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type RefObject } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuBan } from 'react-icons/lu';
import type { z } from 'zod';
import { Button, Dialog, FormAlert, Reveal, Textarea, useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { queryKeys } from '@lib/query-keys';
import { documentTitleKey } from './document-display';
import { documentsApi, type ClinicalDocument } from './documents-api';
import { LIMITS, revokeSchema, type RevokeValues } from './documents-schemas';
import { documentMessages } from './issue-form';

interface RevokeFormProps {
  firstFieldRef: RefObject<HTMLTextAreaElement | null>;
  submitting: boolean;
  onSubmit: (reason: string) => Promise<void>;
  onClose: () => void;
}

function RevokeForm({ firstFieldRef, submitting, onSubmit, onClose }: RevokeFormProps) {
  const { t } = useTranslation('documents');
  const { register, handleSubmit, setError, getErrors, trigger, formState } = useForm<
    RevokeValues,
    unknown,
    z.output<typeof revokeSchema>
  >({ resolver: zodResolver(revokeSchema), defaultValues: { reason: '' } });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    ['reason'],
    undefined,
    documentMessages(),
  );
  const submit = handleSubmit(({ reason }) => run(() => onSubmit(reason)));
  const reason = register('reason');

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <Textarea
        label={t('revoke.reason')}
        hint={t('revoke.reasonHint')}
        placeholder={t('revoke.reasonPlaceholder')}
        rows={3}
        maxLength={LIMITS.reason}
        disabled={submitting}
        error={formState.errors.reason?.message}
        {...reason}
        ref={(element) => {
          reason.ref(element);
          firstFieldRef.current = element;
        }}
      />
      <Reveal value={alert} className="[--reveal-gap:--spacing(4)]">
        {(message) => <FormAlert>{message}</FormAlert>}
      </Reveal>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" disabled={submitting} onClick={onClose}>
          {t('revoke.back')}
        </Button>
        <Button type="submit" variant="danger" loading={submitting} loadingLabel={t('revoke.submitting')}>
          {t('revoke.submit')}
        </Button>
      </div>
    </form>
  );
}

export interface RevokeDialogProps {
  document: ClinicalDocument | null;
  fallbackFocus: RefObject<HTMLElement | null>;
  onClose: () => void;
}

export function RevokeDialog({ document, fallbackFocus, onClose }: RevokeDialogProps) {
  const { t } = useTranslation('documents');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const firstFieldRef = useRef<HTMLTextAreaElement>(null);
  const [submitting, setSubmitting] = useState(false);

  const revoke = async (reason: string) => {
    if (!document) return;
    setSubmitting(true);
    try {
      await documentsApi.revoke(document.id, reason);
      onClose();
      show({ tone: 'success', message: t('revoke.done') });
    } finally {
      setSubmitting(false);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.documents.appointmentAll(document.bookingId),
      });
    }
  };

  return (
    <Dialog
      open={document !== null}
      onClose={onClose}
      title={t('revoke.title')}
      tone="danger"
      icon={<LuBan />}
      description={
        document &&
        t('revoke.description', { kind: t(documentTitleKey(document)), code: document.verificationCode })
      }
      dismissible={!submitting}
      initialFocus={firstFieldRef}
      fallbackFocus={fallbackFocus}
    >
      {document && (
        <RevokeForm
          key={document.id}
          firstFieldRef={firstFieldRef}
          submitting={submitting}
          onSubmit={revoke}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}
