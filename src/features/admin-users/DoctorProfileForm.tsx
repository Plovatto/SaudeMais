import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuTrash2 } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { IdentityHeader } from '@components/forms/IdentityHeader';
import { Button, SettingRow, useToast } from '@components/ui';
import { overline } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { DoctorProfileFields } from './DoctorProfileFields';
import { specialtyFieldProps } from './specialty-field';
import { useDoctorCatalog } from './useDoctorCatalog';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import { syncUser } from './user-cache';
import { userMessages } from './user-messages';
import {
  DOCTOR_FIELDS,
  doctorProfileBody,
  doctorProfileSchema,
  specialtiesBody,
  specialtyValues,
  type DoctorProfileValues,
} from './user-schemas';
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
  const { t } = useTranslation('adminUsers');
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
      specialties: specialtyValues(profile?.specialties ?? []),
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
  const catalog = useDoctorCatalog(profile);
  const { field: specialties } = useController({ control, name: 'specialties' });

  const finish = (updated: AdminUserDetail, message: string) => {
    syncUser(queryClient, updated);
    show({ message, tone: 'success' });
    onBack();
  };

  const onSubmit = handleSubmit((values) =>
    run(async () => {
      if (profile) {
        const body = doctorProfileBody(values);
        const listChanged =
          JSON.stringify(body.specialties) !==
          JSON.stringify(specialtiesBody(specialtyValues(profile.specialties)));
        const changes = {
          ...Object.fromEntries(
            DOCTOR_FIELDS.filter((field) => field !== 'specialties' && dirtyFields[field]).map((field) => [
              field,
              body[field],
            ]),
          ),
          ...(listChanged && { specialties: body.specialties }),
        };
        if (Object.keys(changes).length === 0) onBack();
        else finish(await usersApi.updateDoctorProfile(user.id, changes), t('doctor.updated'));
      } else
        finish(
          await usersApi.createDoctorProfile(user.id, doctorProfileBody(values)),
          t('doctor.created', { name: user.fullName }),
        );
    }),
  );

  return (
    <FormShell
      onSubmit={onSubmit}
      alert={alert}
      submitting={isSubmitting}
      onCancel={onBack}
      submitLabel={t(profile ? 'actions.saveChanges' : 'actions.makeDoctor')}
      submitDisabled={locked || catalog.loading || catalog.error !== null || (profile !== null && !isDirty)}
    >
      <IdentityHeader name={user.fullName} seed={user.id} detail={user.email} />
      <fieldset className="border-border flex flex-col gap-5 border-t pt-5">
        <legend className="contents">
          <span className={cx(overline, 'block')}>{t('doctor.sectionTitle')}</span>
        </legend>
        {!profile && <p className="text-text-secondary -mt-3 text-[0.8125rem]">{t('doctor.hintCreate')}</p>}
        <DoctorProfileFields
          editing={profile !== null}
          catalog={catalog}
          form={{ register, control }}
          names={{
            registryNumber: 'registryNumber',
            registryUf: 'registryUf',
            unitId: 'unitId',
          }}
          specialties={specialtyFieldProps(specialties, errors.specialties)}
          registryNumberError={errors.registryNumber?.message}
          disabled={locked}
          autoFocus
        />
      </fieldset>
      {profile && (
        <SettingRow
          className="border-danger/25 bg-danger-soft/40 rounded-tile mt-2 gap-3 border px-4 py-3"
          title={t('doctor.removeTitle')}
          meta={t('doctor.removeMeta')}
          trailing={
            <Button
              variant="danger-outline"
              size="sm"
              icon={<LuTrash2 />}
              disabled={locked}
              aria-label={t('doctor.removeTitle')}
              onClick={onRemove}
            >
              {t('actions.remove')}
            </Button>
          }
        />
      )}
    </FormShell>
  );
}
