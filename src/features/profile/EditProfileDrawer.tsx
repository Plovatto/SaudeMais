import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { LuLock } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { IdentityFields } from '@components/forms/IdentityFields';
import { IdentityHeader } from '@components/forms/IdentityHeader';
import { PersonalDataFields, ReadOnlyEmailField } from '@components/forms/PersonalDataFields';
import { Drawer, useToast } from '@components/ui';
import { overline } from '@components/ui/styles';
import { areas, type Role } from '@constants/areas';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import { updateProfile } from '@lib/api/profile-api';
import type { CurrentUser } from '@lib/auth/useSession';
import { hasIncompleteDate } from '@lib/form-errors';
import { queryKeys } from '@lib/query-keys';
import { profileBody, profileSchema, profileValues } from './profile-schemas';

const IDENTITY_NAMES = { cpf: 'cpf', sex: 'sex', birthDate: 'birthDate' } as const;

interface EditProfileFormProps {
  user: CurrentUser;
  role: Role;
  withIdentity: boolean;
  onClose: () => void;
  onSaved?: ((user: CurrentUser) => void) | undefined;
  onSubmittingChange: (submitting: boolean) => void;
}

function EditProfileForm({
  user,
  role,
  withIdentity,
  onClose,
  onSaved,
  onSubmittingChange,
}: EditProfileFormProps) {
  const { t } = useTranslation(['profile', 'identity']);
  const identityTitleId = useId();
  const queryClient = useQueryClient();
  const { show } = useToast();
  const {
    register,
    control,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema(withIdentity, user.cpf !== null)),
    defaultValues: profileValues(user),
  });
  const { alert, run, setLocalError } = useFormSubmit({ getErrors, setError, trigger }, [
    'fullName',
    'phone',
    'cpf',
    'sex',
    'birthDate',
  ]);
  useReportSubmitting(isSubmitting, onSubmittingChange);

  const submit = handleSubmit((values) =>
    run(async () => {
      const updated = await updateProfile(profileBody(values, user, withIdentity));
      queryClient.setQueryData(queryKeys.session, updated);
      onClose();
      const completed = !user.identityComplete && updated.identityComplete;
      show({ message: completed ? t('identity:saved') : t('edit.saved'), tone: 'success' });
      onSaved?.(updated);
    }),
  );

  return (
    <FormShell
      onSubmit={async (event) => {
        if (withIdentity && hasIncompleteDate(event.currentTarget, 'birthDate')) {
          event.preventDefault();
          setLocalError('birthDate', 'identity:validation.incompleteBirthDate', { shouldFocus: true });
          return;
        }
        await submit(event);
      }}
      alert={alert}
      submitting={isSubmitting}
      onCancel={onClose}
      submitLabel={t('edit.submit')}
      submitDisabled={!isDirty}
    >
      <IdentityHeader name={user.fullName} seed={user.id} detail={areas[role].label} />
      <PersonalDataFields
        fullName={register('fullName')}
        phone={register('phone')}
        errors={{ fullName: errors.fullName?.message, phone: errors.phone?.message }}
        ownAccount
      />
      <ReadOnlyEmailField
        email={user.email}
        end={<LuLock aria-hidden className="text-text-muted me-3.5 shrink-0" />}
        hint={t('edit.emailHint')}
      />
      {withIdentity && (
        <div
          role="group"
          aria-labelledby={identityTitleId}
          className="border-border flex flex-col gap-4 border-t pt-5"
        >
          <p id={identityTitleId} className={overline}>
            {t('identity:section.title')}
          </p>
          <IdentityFields
            form={{ register, control }}
            names={IDENTITY_NAMES}
            errors={{ cpf: errors.cpf?.message, birthDate: errors.birthDate?.message }}
            lockedCpf={user.cpf}
          />
        </div>
      )}
    </FormShell>
  );
}

export interface EditProfileDrawerProps extends Omit<EditProfileFormProps, 'onSubmittingChange'> {
  open: boolean;
}

export function EditProfileDrawer({ open, ...props }: EditProfileDrawerProps) {
  const { t } = useTranslation('profile');
  const [submitting, setSubmitting] = useState(false);
  return (
    <Drawer open={open} onClose={props.onClose} title={t('hero.edit')} dismissible={!submitting}>
      {open && <EditProfileForm {...props} onSubmittingChange={setSubmitting} />}
    </Drawer>
  );
}
