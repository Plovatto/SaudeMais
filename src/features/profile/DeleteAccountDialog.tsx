import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useRef, useState, type RefObject } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuTrash2 } from 'react-icons/lu';
import { Button, Dialog, FormAlert, Input, PasswordInput, Reveal } from '@components/ui';
import { footerBar } from '@components/ui/styles';
import type { Role } from '@constants/areas';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import { endSession } from '@lib/auth/session';
import { cx } from '@lib/cx';
import { liveLabels } from '@lib/live-labels';
import { i18n } from '@lib/i18n';
import { deleteAccount } from './profile-api';
import { deletionSchema, deletionWord, type DeletionValues } from './profile-schemas';

const CONSEQUENCES = {
  patient: ['data', 'bookings', 'records', 'access'],
  doctor: ['contact', 'visits', 'authorship', 'access'],
  staff: ['data', 'access'],
} as const;

const consequencesOf = (roles: readonly Role[]) =>
  CONSEQUENCES[roles.includes('doctor') ? 'doctor' : roles.includes('patient') ? 'patient' : 'staff'];

const deletionMessages = liveLabels({}, ['ACCOUNT_DELETION_NOT_ALLOWED'] as const, () =>
  i18n.t('privacy:messages.notAllowed'),
);

const emptyDeletion: DeletionValues = { currentPassword: '', confirmation: '' };

interface DeletionFormProps {
  roles: readonly Role[];
  onClose: () => void;
  onSubmittingChange: (submitting: boolean) => void;
  firstFieldRef: RefObject<HTMLInputElement | null>;
}

function DeletionForm({ roles, onClose, onSubmittingChange, firstFieldRef }: DeletionFormProps) {
  const { t } = useTranslation(['privacy', 'common']);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DeletionValues>({ resolver: zodResolver(deletionSchema), defaultValues: emptyDeletion });
  const values = useWatch({ control });
  const canSubmit = deletionSchema.safeParse(values).success;
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    ['currentPassword', 'confirmation'],
    undefined,
    deletionMessages,
  );
  useReportSubmitting(isSubmitting, onSubmittingChange);
  const password = register('currentPassword');
  const word = deletionWord();
  const consequencesId = useId();

  const onSubmit = handleSubmit((submitted) =>
    run(async () => {
      await deleteAccount(submitted);
      endSession('deleted');
    }),
  );

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
      <section aria-labelledby={consequencesId} className="flex flex-col gap-2">
        <h3 id={consequencesId} className="text-text text-sm font-semibold">
          {t('dialog.consequencesLabel')}
        </h3>
        <ul className="text-text-secondary marker:text-danger-text flex list-disc flex-col gap-1.5 ps-5 text-[0.8125rem]/[1.5]">
          {consequencesOf(roles).map((key) => (
            <li key={key}>{t(`dialog.consequences.${key}`)}</li>
          ))}
        </ul>
        <p className="text-text-muted text-[0.8125rem]">{t('dialog.exportHint')}</p>
      </section>
      <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col gap-4">
        <PasswordInput
          label={t('dialog.password')}
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...password}
          ref={(element) => {
            password.ref(element);
            firstFieldRef.current = element;
          }}
        />
        <Input
          label={t('dialog.confirmation', { word })}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder={word}
          error={errors.confirmation?.message}
          {...register('confirmation')}
        />
      </fieldset>
      <Reveal value={alert} className="[--reveal-gap:--spacing(1)]">
        {(message) => <FormAlert>{message}</FormAlert>}
      </Reveal>
      <div
        className={cx(footerBar, '-mx-6 -mb-6 grid grid-cols-2 gap-2.5 px-6 py-3.5 sm:flex sm:justify-end')}
      >
        <Button variant="secondary" disabled={isSubmitting} onClick={onClose}>
          {t('common:actions.cancel')}
        </Button>
        <Button
          type="submit"
          variant="danger"
          loading={isSubmitting}
          disabled={!canSubmit}
          icon={<LuTrash2 />}
        >
          {t('dialog.confirm')}
        </Button>
      </div>
    </form>
  );
}

export interface DeleteAccountDialogProps {
  open: boolean;
  roles: readonly Role[];
  onClose: () => void;
  fallbackFocus: RefObject<HTMLElement | null>;
}

export function DeleteAccountDialog({ open, roles, onClose, fallbackFocus }: DeleteAccountDialogProps) {
  const { t } = useTranslation('privacy');
  const [submitting, setSubmitting] = useState(false);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('dialog.title')}
      description={t('dialog.description')}
      icon={<LuTrash2 />}
      tone="danger"
      dismissible={!submitting}
      fallbackFocus={fallbackFocus}
      initialFocus={firstFieldRef}
    >
      {open && (
        <DeletionForm
          roles={roles}
          onClose={onClose}
          onSubmittingChange={setSubmitting}
          firstFieldRef={firstFieldRef}
        />
      )}
    </Dialog>
  );
}
