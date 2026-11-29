import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { LuTrash2 } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { IdentityHeader } from '@components/forms/IdentityHeader';
import { Button, SettingRow, useToast } from '@components/ui';
import { DoctorProfileFields } from './DoctorProfileFields';
import { useDoctorCatalog } from './useDoctorCatalog';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import { syncUser } from './user-cache';
import { userMessages } from './user-messages';
import { DOCTOR_FIELDS, doctorProfileSchema, type DoctorProfileValues } from './user-schemas';
import { usersApi, type AdminUserDetail } from './users-api';

export interface DoctorProfileFormProps {
  user: AdminUserDetail;
  locked: boolean;
  onBack: () => void;
  onRemove: () => void;
  onSubmittingChange: (submitting: boolean) => void;
}

export function DoctorProfileForm({
  user,
  locked,
  onBack,
  onRemove,
  onSubmittingChange,
}: DoctorProfileFormProps) {
  const queryClient = useQueryClient();
  const { show } = useToast();
  const profile = user.doctorProfile;
  const {
    register,
    control,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    formState: { errors, isSubmitting, isDirty, dirtyFields },
  } = useForm<DoctorProfileValues>({
    resolver: zodResolver(doctorProfileSchema),
    defaultValues: {
      specialtyId: profile?.specialtyId ?? '',
      registryNumber: profile?.registryNumber ?? '',
      registryUf: profile?.registryUf ?? '',
      unitId: profile?.unitId ?? '',
    },
  });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    DOCTOR_FIELDS,
    undefined,
    userMessages,
  );
  useReportSubmitting(isSubmitting, onSubmittingChange);
  const catalog = useDoctorCatalog(profile, useWatch({ control, name: 'specialtyId' }));

  const finish = (updated: AdminUserDetail, message: string) => {
    syncUser(queryClient, updated);
    show({ message, tone: 'success' });
    onBack();
  };

  const onSubmit = handleSubmit((values) =>
    run(async () => {
      if (profile) {
        const changes = Object.fromEntries(
          DOCTOR_FIELDS.filter((field) => dirtyFields[field]).map((field) => [field, values[field]]),
        );
        finish(await usersApi.updateDoctorProfile(user.id, changes), 'Perfil de médico atualizado.');
      } else
        finish(
          await usersApi.createDoctorProfile(user.id, values),
          `${user.fullName} agora tem perfil de médico.`,
        );
    }),
  );

  return (
    <FormShell
      onSubmit={onSubmit}
      alert={alert}
      submitting={isSubmitting}
      onCancel={onBack}
      submitLabel={profile ? 'Salvar alterações' : 'Tornar médico'}
      submitDisabled={locked || catalog.loading || catalog.error !== null || (profile !== null && !isDirty)}
    >
      <IdentityHeader name={user.fullName} seed={user.id} detail={user.email} />
      <fieldset className="border-border flex flex-col gap-4 border-t pt-5">
        <legend className="contents">
          <span className="text-text block text-[0.9375rem] font-semibold">Dados profissionais</span>
        </legend>
        <p className="text-text-muted -mt-2 text-[0.8125rem]">
          {profile
            ? 'Mudar a especialidade ou a unidade só é possível sem consultas futuras.'
            : 'Preencha os dados profissionais para dar o perfil de médico a esta conta.'}
        </p>
        <DoctorProfileFields
          catalog={catalog}
          form={{ register, control }}
          names={{
            specialtyId: 'specialtyId',
            registryNumber: 'registryNumber',
            registryUf: 'registryUf',
            unitId: 'unitId',
          }}
          registryNumberError={errors.registryNumber?.message}
          disabled={locked}
          autoFocus
        />
      </fieldset>
      {profile && (
        <SettingRow
          className="border-border gap-3 border-t pt-5"
          title="Remover perfil de médico"
          meta="A conta continua ativa como paciente."
          trailing={
            <Button
              variant="danger-outline"
              size="sm"
              icon={<LuTrash2 />}
              disabled={locked}
              aria-label="Remover perfil de médico"
              onClick={onRemove}
            >
              Remover
            </Button>
          }
        />
      )}
    </FormShell>
  );
}
