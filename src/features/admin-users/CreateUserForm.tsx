import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Controller, useController, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuMail, LuUserCog } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { PersonalDataFields } from '@components/forms/PersonalDataFields';
import { Dropdown, Input, Reveal, useToast } from '@components/ui';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import { DoctorProfileFields } from './DoctorProfileFields';
import { ROLE_META } from './role-meta';
import { specialtyFieldProps } from './specialty-field';
import { useDoctorCatalog } from './useDoctorCatalog';
import { syncUser } from './user-cache';
import { userMessages } from './user-messages';
import {
  createUserBody,
  createUserSchema,
  DOCTOR_FIELDS,
  emptyCreateUser,
  USER_ROLES,
  type CreateUserValues,
} from './user-schemas';
import { usersApi } from './users-api';

const FIELDS = [
  'fullName',
  'email',
  'phone',
  'role',
  ...DOCTOR_FIELDS.map((field) => `doctorProfile.${field}` as const),
] as const;

const ALIASES = Object.fromEntries(DOCTOR_FIELDS.map((field) => [field, `doctorProfile.${field}` as const]));

export interface CreateUserFormProps {
  onClose: () => void;
  onSubmittingChange: (submitting: boolean) => void;
}

export function CreateUserForm({ onClose, onSubmittingChange }: CreateUserFormProps) {
  const { t } = useTranslation(['adminUsers', 'common']);
  const queryClient = useQueryClient();
  const { show } = useToast();
  const {
    register,
    control,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: emptyCreateUser,
  });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    FIELDS,
    undefined,
    userMessages,
    ALIASES,
  );
  const role = useWatch({ control, name: 'role' });
  const catalog = useDoctorCatalog(null);
  const { field: specialties } = useController({ control, name: 'doctorProfile.specialties' });
  const doctorErrors = errors.doctorProfile;
  useReportSubmitting(isSubmitting, onSubmittingChange);

  const onSubmit = handleSubmit((values) =>
    run(async () => {
      syncUser(queryClient, await usersApi.create(createUserBody(values)));
      show({ message: t('create.created'), tone: 'success' });
      onClose();
    }),
  );

  return (
    <FormShell
      onSubmit={onSubmit}
      alert={alert}
      submitting={isSubmitting}
      onCancel={onClose}
      submitLabel={t('create.submit')}
      submitDisabled={role === 'doctor' && (catalog.loading || catalog.error !== null)}
    >
      <Input
        label={t('common:fields.email')}
        type="email"
        autoComplete="off"
        placeholder={t('create.emailPlaceholder')}
        hint={t('create.emailHint')}
        icon={<LuMail />}
        error={errors.email?.message}
        {...register('email')}
      />
      <PersonalDataFields
        fullName={register('fullName')}
        phone={register('phone')}
        errors={{ fullName: errors.fullName?.message, phone: errors.phone?.message }}
        ownAccount={false}
        phoneHint={t('create.phoneHint')}
      />
      <Controller
        control={control}
        name="role"
        render={({ field, fieldState }) => (
          <Dropdown
            ref={field.ref}
            label={t('create.roleLabel')}
            placeholder={t('create.rolePlaceholder')}
            icon={<LuUserCog />}
            options={USER_ROLES.map((value) => ({
              value,
              label: ROLE_META[value].label,
              hint: t(`create.roleHints.${value}`),
            }))}
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
      <Reveal value={role === 'doctor' || null} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <div className="flex flex-col gap-4">
            <DoctorProfileFields
              catalog={catalog}
              form={{ register, control }}
              names={{
                registryNumber: 'doctorProfile.registryNumber',
                registryUf: 'doctorProfile.registryUf',
                unitId: 'doctorProfile.unitId',
              }}
              specialties={specialtyFieldProps(specialties, doctorErrors?.specialties)}
              registryNumberError={doctorErrors?.registryNumber?.message}
            />
          </div>
        )}
      </Reveal>
    </FormShell>
  );
}
