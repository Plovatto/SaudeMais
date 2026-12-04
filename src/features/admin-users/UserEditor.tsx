import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type ReactNode, type RefObject } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { LuKeyRound, LuPencil, LuPower, LuSend, LuShieldCheck, LuShieldOff, LuUndo2 } from 'react-icons/lu';
import { FormShell } from '@components/forms/FormShell';
import { FormTabs } from '@components/forms/FormTabs';
import { IdentityHeader } from '@components/forms/IdentityHeader';
import { CpfInput, MaskedCpfField } from '@components/forms/IdentityFields';
import { PersonalDataFields } from '@components/forms/PersonalDataFields';
import { Button, FormAlert, Reveal, SettingRow, StatusChip, Switch, useToast } from '@components/ui';
import { tile } from '@components/ui/styles';
import { useFormSubmit } from '@hooks/useFormSubmit';
import { useReportSubmitting } from '@hooks/useReportSubmitting';
import { formatCivilDate } from '@lib/date';
import { errorMessage } from '@lib/messages/errors';
import { specialtyNames } from '@lib/specialty-names';
import { syncUser, type UserLocks } from './user-cache';
import { userMessages } from './user-messages';
import { userEditorBody, userEditorSchema, userEditorValues, type UserEditorValues } from './user-schemas';
import { ROLE_META } from './role-meta';
import { StatusBadge } from './UserBadges';
import { deletedOn, shownName } from './user-identity';
import { usersApi, type AdminUserDetail } from './users-api';
import type { useUserActions } from './useUserActions';

type UserActions = ReturnType<typeof useUserActions>;

interface SectionProps {
  user: AdminUserDetail;
  locks: UserLocks;
}

const rowList = 'border-border divide-border rounded-tile flex flex-col divide-y border';

function ActionRow({
  icon,
  title,
  meta,
  action,
}: {
  icon: ReactNode;
  title: string;
  meta: ReactNode;
  action?: ReactNode;
}) {
  return (
    <SettingRow
      as="li"
      className="gap-3 px-3.5 py-3"
      leading={
        <span aria-hidden className={tile}>
          {icon}
        </span>
      }
      title={title}
      meta={meta}
      trailing={action && <span className="flex w-34 shrink-0 [&>*]:w-full">{action}</span>}
    />
  );
}

function RolesSection({
  user,
  locks,
  actions,
  doctorButton,
  focusDoctor,
  onDoctor,
}: SectionProps & {
  actions: UserActions;
  doctorButton: RefObject<HTMLButtonElement | null>;
  focusDoctor: boolean;
  onDoctor: () => void;
}) {
  const isAdmin = user.roles.includes('admin');
  const profile = user.doctorProfile;
  const frozen = locks.isInactive;
  const ownAdmin = isAdmin && locks.isSelf;
  const ownAdminHint = useId();
  const { t } = useTranslation('adminUsers');
  const Doctor = ROLE_META.doctor.icon;
  const Patient = ROLE_META.patient.icon;
  return (
    <div className="flex flex-col gap-3">
      <ul className={rowList}>
        <ActionRow
          icon={<Doctor />}
          title={ROLE_META.doctor.label}
          meta={
            <span key={profile ? 'doctor' : 'none'} className="motion-safe:animate-fade-quick">
              {profile
                ? t('editor.roles.doctorSummary', {
                    specialty: specialtyNames(profile.specialties),
                    council: profile.council,
                    number: profile.registryNumber,
                    uf: profile.registryUf,
                    unit: profile.unitName,
                  })
                : t('editor.roles.noDoctor')}
            </span>
          }
          action={
            <Button
              ref={doctorButton}
              variant="secondary"
              size="sm"
              disabled={frozen}
              autoFocus={focusDoctor}
              aria-label={profile ? t('editor.roles.editLabel') : undefined}
              onClick={onDoctor}
            >
              {t(profile ? 'editor.roles.edit' : 'actions.makeDoctor')}
            </Button>
          }
        />
        <ActionRow
          icon={isAdmin ? <LuShieldCheck /> : <LuShieldOff />}
          title={ROLE_META.admin.label}
          meta={t(isAdmin ? 'editor.roles.adminOn' : 'editor.roles.adminOff')}
          action={
            <Button
              variant="secondary"
              size="sm"
              disabled={frozen || ownAdmin}
              aria-describedby={ownAdmin ? ownAdminHint : undefined}
              loading={actions.isBusy(user, 'grantAdmin', 'revokeAdmin')}
              onClick={() => actions.request(isAdmin ? 'revokeAdmin' : 'grantAdmin', user)}
            >
              {t(isAdmin ? 'actions.removeAdmin' : 'actions.makeAdmin')}
            </Button>
          }
        />
        {user.roles.includes('patient') && (
          <ActionRow icon={<Patient />} title={ROLE_META.patient.label} meta={t('editor.roles.patient')} />
        )}
      </ul>
      <Reveal value={ownAdmin || null} className="[--reveal-gap:--spacing(3)]">
        {() => (
          <p id={ownAdminHint} className="text-text-secondary text-[0.8125rem]">
            {t('editor.roles.ownAdminHint')}
          </p>
        )}
      </Reveal>
    </div>
  );
}

function SecuritySection({ user, locks, actions }: SectionProps & { actions: UserActions }) {
  const { t } = useTranslation('adminUsers');
  const { show } = useToast();
  const selfHint = useId();
  const send = useMutation({
    mutationFn: () => usersApi.sendPasswordReset(user.id),
    onSuccess: () =>
      show({ message: t('editor.security.resetSent', { email: user.email }), tone: 'success' }),
  });
  return (
    <div className="flex flex-col gap-3">
      <ul className={rowList}>
        <ActionRow
          icon={<LuKeyRound />}
          title={t('editor.security.resetTitle')}
          meta={t('editor.security.resetMeta')}
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={<LuSend />}
              loading={send.isPending}
              disabled={locks.isInactive}
              aria-label={t('editor.security.sendLinkLabel')}
              onClick={() => send.mutate()}
            >
              {t('editor.security.sendLink')}
            </Button>
          }
        />
        <ActionRow
          icon={<LuPower />}
          title={t('editor.security.accessTitle')}
          meta={t(locks.isInactive ? 'editor.security.accessInactive' : 'editor.security.accessActive')}
          action={
            <Switch
              label={t('editor.security.accessTitle')}
              labelHidden
              checked={!locks.isInactive}
              disabled={locks.isDeleted || (locks.isSelf && !locks.isInactive)}
              ariaDescribedBy={locks.isSelf ? selfHint : undefined}
              busy={actions.isBusy(user, 'deactivate', 'reactivate')}
              onCheckedChange={(active) => actions.request(active ? 'reactivate' : 'deactivate', user)}
            />
          }
        />
      </ul>
      <Reveal
        value={send.isError && errorMessage(send.error, userMessages)}
        className="[--reveal-gap:--spacing(3)]"
      >
        {(message) => <FormAlert>{message}</FormAlert>}
      </Reveal>
      <Reveal value={locks.isSelf || null} className="[--reveal-gap:--spacing(3)]">
        {() => (
          <p id={selfHint} className="text-text-secondary text-[0.8125rem]">
            {t('editor.security.selfHint')}
          </p>
        )}
      </Reveal>
    </div>
  );
}

export interface UserEditorProps extends SectionProps {
  actions: UserActions;
  doctorButton: RefObject<HTMLButtonElement | null>;
  focusDoctor: boolean;
  onDoctor: () => void;
  onClose: () => void;
  onSubmittingChange: (submitting: boolean) => void;
}

export function UserEditor({
  user,
  locks,
  actions,
  doctorButton,
  focusDoctor,
  onDoctor,
  onClose,
  onSubmittingChange,
}: UserEditorProps) {
  const { t } = useTranslation('adminUsers');
  const queryClient = useQueryClient();
  const { show } = useToast();
  const cpfFieldId = useId();
  const [correctingCpf, setCorrectingCpf] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    getErrors,
    trigger,
    resetField,
    formState: { errors, isSubmitting, isDirty, submitCount },
  } = useForm<UserEditorValues>({
    resolver: zodResolver(userEditorSchema),
    defaultValues: userEditorValues(user),
  });
  const { alert, run } = useFormSubmit(
    { getErrors, setError, trigger },
    ['fullName', 'phone', 'cpf'],
    undefined,
    userMessages,
  );
  useReportSubmitting(isSubmitting, onSubmittingChange);

  const onSubmit = handleSubmit((values) =>
    run(async () => {
      syncUser(queryClient, await usersApi.update(user.id, userEditorBody(values)));
      show({ message: t('editor.updated'), tone: 'success' });
      onClose();
    }),
  );

  return (
    <FormShell
      onSubmit={onSubmit}
      alert={null}
      submitting={isSubmitting}
      onCancel={onClose}
      submitLabel={t('actions.saveChanges')}
      submitDisabled={locks.isInactive || !isDirty}
    >
      <IdentityHeader
        name={shownName(user)}
        seed={user.id}
        detail={deletedOn(user) ?? user.email}
        meta={t('editor.registered', { date: formatCivilDate(user.createdAt) })}
        aside={
          <>
            <StatusBadge inactive={locks.isInactive} deleted={locks.isDeleted} />
            {locks.isSelf && <StatusChip tone="neutral">{t('self')}</StatusChip>}
          </>
        }
      />
      <Reveal value={locks.isInactive || null} className="[--reveal-gap:--spacing(4)]">
        {() => (
          <FormAlert tone="warning" role="note">
            {user.anonymizedAt
              ? t('editor.deletedNote', { date: formatCivilDate(user.anonymizedAt) })
              : t('editor.inactiveNote')}
          </FormAlert>
        )}
      </Reveal>
      <FormTabs
        id="user-editor"
        label={t('editor.tabsLabel')}
        attempt={submitCount}
        initial={focusDoctor ? 'perfis' : undefined}
        tabs={[
          {
            value: 'dados',
            label: t('editor.tabs.personal'),
            invalid: Boolean(errors.fullName ?? errors.phone ?? errors.cpf),
            content: (
              <>
                <PersonalDataFields
                  fullName={register('fullName')}
                  phone={register('phone')}
                  errors={{ fullName: errors.fullName?.message, phone: errors.phone?.message }}
                  locked={locks.isInactive}
                  ownAccount={false}
                />
                <MaskedCpfField
                  cpf={user.cpf}
                  heldCpf={user.heldCpf}
                  action={
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={correctingCpf ? <LuUndo2 /> : <LuPencil />}
                      disabled={locks.isInactive}
                      aria-expanded={correctingCpf}
                      aria-controls={correctingCpf ? cpfFieldId : undefined}
                      onClick={() => {
                        if (correctingCpf) resetField('cpf');
                        setCorrectingCpf(!correctingCpf);
                      }}
                    >
                      {t(correctingCpf ? 'editor.cpf.keep' : 'editor.cpf.correct')}
                    </Button>
                  }
                />
                <Reveal value={correctingCpf || null} className="[--reveal-gap:--spacing(1)]">
                  {() => (
                    <div id={cpfFieldId}>
                      <CpfInput
                        registration={register('cpf')}
                        label={t('editor.cpf.label')}
                        hint={t('editor.cpf.hint')}
                        error={errors.cpf?.message}
                      />
                    </div>
                  )}
                </Reveal>
                <Reveal value={alert} className="[--reveal-gap:--spacing(3)]">
                  {(message) => <FormAlert>{message}</FormAlert>}
                </Reveal>
              </>
            ),
          },
          {
            value: 'perfis',
            label: t('editor.tabs.roles'),
            content: (
              <RolesSection
                user={user}
                locks={locks}
                actions={actions}
                doctorButton={doctorButton}
                focusDoctor={focusDoctor}
                onDoctor={onDoctor}
              />
            ),
          },
          {
            value: 'seguranca',
            label: t('editor.tabs.security'),
            content: <SecuritySection user={user} locks={locks} actions={actions} />,
          },
        ]}
      />
    </FormShell>
  );
}
