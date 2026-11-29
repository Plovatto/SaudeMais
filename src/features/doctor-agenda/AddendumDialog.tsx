import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, type RefObject } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button, Dialog, FormAlert, Reveal, Textarea, useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { queryKeys } from '@lib/query-keys';
import { freeText } from '@lib/validation/text';
import { doctorApi } from './doctor-api';
import { ADDENDUM_MAX } from './record-schema';

const FIELDS = ['text'] as const;

const addendumSchema = (required: string) =>
  z.object({
    text: freeText(ADDENDUM_MAX).refine((value) => value.length > 0, { error: required }),
  });

type AddendumValues = z.input<ReturnType<typeof addendumSchema>>;

interface AddendumFormProps {
  appointmentId: string;
  onClose: () => void;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
}

function AddendumForm({ appointmentId, onClose, fieldRef }: AddendumFormProps) {
  const { t } = useTranslation('visitAssessment');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const schema = useMemo(() => addendumSchema(t('addendum.required')), [t]);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<AddendumValues>({ resolver: zodResolver(schema), defaultValues: { text: '' } });
  const { alert, run } = useFormSubmit({ getErrors, setError, trigger }, FIELDS);
  const submit = handleSubmit(({ text }) =>
    run(async () => {
      const saved = await doctorApi.addAddendum(appointmentId, text);
      queryClient.setQueryData(queryKeys.doctor.visitRecord(appointmentId), saved);
      void queryClient.invalidateQueries({ queryKey: queryKeys.doctor.noteHistory(appointmentId) });
      show({ message: t('addendum.saved'), tone: 'success' });
      onClose();
    }),
  );
  const field = register('text');
  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
      <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col">
        <Textarea
          label={t('addendum.label')}
          rows={5}
          maxLength={ADDENDUM_MAX}
          error={errors.text?.message}
          {...field}
          ref={(element) => {
            field.ref(element);
            fieldRef.current = element;
          }}
        />
      </fieldset>
      <Reveal value={alert} className="[--reveal-gap:--spacing(4)]">
        {(message) => <FormAlert>{message}</FormAlert>}
      </Reveal>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" disabled={isSubmitting} onClick={onClose}>
          {t('addendum.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} loadingLabel={t('addendum.saving')}>
          {t('addendum.save')}
        </Button>
      </div>
    </form>
  );
}

export interface AddendumDialogProps {
  appointmentId: string;
  open: boolean;
  onClose: () => void;
  fallbackFocus?: RefObject<HTMLElement | null>;
}

export function AddendumDialog({ appointmentId, open, onClose, fallbackFocus }: AddendumDialogProps) {
  const { t } = useTranslation('visitAssessment');
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('addendum.title')}
      description={t('addendum.description')}
      wide
      initialFocus={fieldRef}
      fallbackFocus={fallbackFocus}
    >
      {open && <AddendumForm appointmentId={appointmentId} onClose={onClose} fieldRef={fieldRef} />}
    </Dialog>
  );
}
