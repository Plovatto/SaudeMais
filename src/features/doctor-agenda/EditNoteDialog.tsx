import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, type RefObject } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button, Dialog, FormAlert, Reveal, useToast } from '@components/ui';
import { NOTE_KEYS, type NoteKey } from '@constants/visit-record';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { formatDateTime } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { doctorApi, type VisitRecord } from './doctor-api';
import { filledNote, noteShape } from './record-schema';
import { NoteFields } from './RecordSteps';

const FIELDS = NOTE_KEYS.map((key) => `note.${key}` as const);

const editSchema = (message: string) =>
  z
    .object({ note: z.object(noteShape()) })
    .refine(({ note }) => filledNote(note) !== undefined, { message, path: ['note', 'chiefComplaint'] });

type EditValues = z.input<ReturnType<typeof editSchema>>;

const valuesOf = (record: VisitRecord): EditValues => ({
  note: Object.fromEntries(NOTE_KEYS.map((key) => [key, record.note?.[key] ?? ''])) as Record<
    NoteKey,
    string
  >,
});

interface EditNoteFormProps {
  appointmentId: string;
  record: VisitRecord;
  onClose: () => void;
}

function EditNoteForm({ appointmentId, record, onClose }: EditNoteFormProps) {
  const { t } = useTranslation('visitRecord');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const schema = useMemo(() => editSchema(t('errors.noteRequired')), [t]);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<EditValues>({
    resolver: zodResolver(schema),
    defaultValues: valuesOf(record),
  });
  const { alert, run } = useFormSubmit({ getErrors, setError, trigger }, FIELDS);
  const submit = handleSubmit(({ note }) =>
    run(async () => {
      const changed = NOTE_KEYS.filter((key) => dirtyFields.note?.[key]);
      if (changed.length === 0) return onClose();
      const saved = await doctorApi.updateNote(
        appointmentId,
        Object.fromEntries(changed.map((key) => [key, note[key]])),
      );
      queryClient.setQueryData(queryKeys.doctor.visitRecord(appointmentId), saved);
      void queryClient.invalidateQueries({ queryKey: queryKeys.doctor.noteHistory(appointmentId) });
      show({ message: t('edit.saved'), tone: 'success' });
      onClose();
    }),
  );
  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
      <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col">
        <legend className="sr-only">{t('edit.title')}</legend>
        <NoteFields field={(key) => register(`note.${key}`)} error={(key) => errors.note?.[key]?.message} />
      </fieldset>
      <Reveal value={alert} className="[--reveal-gap:--spacing(4)]">
        {(message) => <FormAlert>{message}</FormAlert>}
      </Reveal>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" disabled={isSubmitting} onClick={onClose}>
          {t('edit.cancel')}
        </Button>
        <Button type="submit" loading={isSubmitting} loadingLabel={t('edit.saving')}>
          {t('edit.save')}
        </Button>
      </div>
    </form>
  );
}

export interface EditNoteDialogProps {
  appointmentId: string;
  record: VisitRecord | null;
  onClose: () => void;
  fallbackFocus?: RefObject<HTMLElement | null>;
}

export function EditNoteDialog({ appointmentId, record, onClose, fallbackFocus }: EditNoteDialogProps) {
  const { t } = useTranslation('visitRecord');
  return (
    <Dialog
      open={record !== null}
      onClose={onClose}
      title={t('edit.title')}
      description={
        record?.editableUntil && t('edit.description', { date: formatDateTime(record.editableUntil) })
      }
      wide
      fallbackFocus={fallbackFocus}
    >
      {record && <EditNoteForm appointmentId={appointmentId} record={record} onClose={onClose} />}
    </Dialog>
  );
}
