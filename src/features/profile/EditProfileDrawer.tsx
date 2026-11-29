import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { LuCake, LuLock } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { IdentityHeader } from '@components/forms/IdentityHeader';
import { PersonalDataFields, ReadOnlyEmailField } from '@components/forms/PersonalDataFields';
import { Drawer, Input, useToast } from '@components/ui';
import { areas, type Role } from '@constants/areas';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useLocalizedErrors } from '@hooks/useLocalizedErrors';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import type { CurrentUser } from '@lib/auth/useSession';
import { queryKeys } from '@lib/query-keys';
import { updateProfile } from './profile-api';
import {
  birthDateLimits,
  profileBody,
  profileSchema,
  profileValues,
  type ProfileValues,
} from './profile-schemas';

function hasIncompleteBirthDate(form: HTMLFormElement): boolean {
  const field = form.elements.namedItem('birthDate');
  return field instanceof HTMLInputElement && field.validity.badInput;
}

interface EditProfileFormProps {
  user: CurrentUser;
  role: Role;
  withBirthDate: boolean;
  onClose: () => void;
  onSubmittingChange: (submitting: boolean) => void;
}

function EditProfileForm({ user, role, withBirthDate, onClose, onSubmittingChange }: EditProfileFormProps) {
  const { t } = useTranslation('profile');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    getFieldState,
    trigger,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: profileValues(user) });
  const setLocalizedError = useLocalizedErrors({ getFieldState, setError });
  const { alert, run } = useFormSubmit({ getErrors, setError, trigger }, ['fullName', 'phone', 'birthDate']);
  useReportSubmitting(isSubmitting, onSubmittingChange);

  const submit = handleSubmit((values) =>
    run(async () => {
      const updated = await updateProfile(profileBody(values, withBirthDate));
      queryClient.setQueryData(queryKeys.session, updated);
      onClose();
      show({ message: t('edit.saved'), tone: 'success' });
    }),
  );

  return (
    <FormShell
      onSubmit={async (event) => {
        if (hasIncompleteBirthDate(event.currentTarget)) {
          event.preventDefault();
          setLocalizedError('birthDate', () => t('validation.incompleteBirthDate'), { shouldFocus: true });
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
      {withBirthDate && (
        <Input
          label={t('edit.birthDate')}
          type="date"
          autoComplete="bday"
          icon={<LuCake />}
          hint={t('edit.birthDateHint')}
          {...birthDateLimits()}
          error={errors.birthDate?.message}
          {...register('birthDate')}
        />
      )}
      <ReadOnlyEmailField
        email={user.email}
        end={<LuLock aria-hidden className="text-text-muted me-3.5 shrink-0" />}
        hint={t('edit.emailHint')}
      />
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
