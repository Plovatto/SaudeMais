import { useTranslation } from 'react-i18next';
import { LuStethoscope } from 'react-icons/lu';
import { ActiveField } from '@components/forms/FormFields';
import { FormShell } from '@components/forms/FormShell';
import { Input } from '@components/ui';
import { queryKeys } from '@lib/query-keys';
import { CatalogCard } from './CatalogCard';
import { specialtiesApi, type Specialty } from './settings-api';
import { specialtySchema } from './settings-schemas';
import { TranslationFields } from './TranslationFields';
import { useCatalogForm } from './useCatalogForm';
import { useContentTranslations, type ContentTranslations } from './useContentTranslations';

const TRANSLATED = ['name'] as const;

const valuesOf = (specialty: Specialty | null, translation: ContentTranslations<'name'>) => ({
  name: translation.main('name', specialty?.name ?? ''),
  council: specialty?.council ?? 'CRM',
  appointmentDurationMin: specialty?.appointmentDurationMin ?? 30,
  isActive: specialty?.isActive ?? true,
  translations: translation.defaults,
});

function SpecialtyForm({ specialty, onDone }: { specialty: Specialty | null; onDone: () => void }) {
  const { t } = useTranslation('adminSettings');
  const translation = useContentTranslations(specialty, TRANSLATED);
  const form = useCatalogForm({
    schema: specialtySchema,
    defaultValues: valuesOf(specialty, translation),
    fields: ['name', 'council', 'appointmentDurationMin'],
    aliases: translation.aliases,
    editing: specialty !== null,
    pendingChanges: translation.hasKept,
    save: (values, dirty) =>
      specialtiesApi.save(specialty?.id ?? null, translation.withTranslations(values, dirty), dirty),
    invalidate: [
      queryKeys.catalog.specialties,
      queryKeys.catalog.activeSpecialties,
      queryKeys.adminUsers.all,
      queryKeys.doctorSchedule,
    ],
    success: specialty ? t('specialties.updated') : t('specialties.created'),
    onDone,
  });
  const { errors, isSubmitting, dirtyFields } = form.formState;
  return (
    <FormShell
      onSubmit={form.onSubmit}
      alert={form.alert}
      submitting={isSubmitting}
      onCancel={onDone}
      submitDisabled={form.unchanged}
    >
      <Input
        label={t('catalog.name')}
        placeholder={t('specialties.namePlaceholder')}
        autoComplete="off"
        {...translation.mainProps('name', dirtyFields.name)}
        error={errors.name?.message}
        {...form.register('name')}
      />
      <Input
        label={t('specialties.councilLabel')}
        placeholder={t('specialties.councilPlaceholder')}
        hint={t('specialties.councilHint')}
        autoComplete="off"
        error={errors.council?.message}
        {...form.register('council')}
      />
      <Input
        label={t('specialties.durationLabel')}
        placeholder={t('catalog.exampleDuration')}
        type="number"
        inputMode="numeric"
        step={5}
        hint={t('specialties.durationHint')}
        error={errors.appointmentDurationMin?.message}
        {...form.register('appointmentDurationMin', { valueAsNumber: true })}
      />
      <TranslationFields
        control={form.control}
        translation={translation}
        fields={[{ name: 'name', label: t('catalog.name'), maxLength: 80 }]}
      />
      {specialty && (
        <ActiveField
          control={form.control}
          name="isActive"
          label={t('specialties.activeLabel')}
          hint={t('catalog.inactiveHint.feminine')}
        />
      )}
    </FormShell>
  );
}

export function SpecialtiesSection() {
  const { t } = useTranslation('adminSettings');
  return (
    <CatalogCard<Specialty>
      id="especialidades"
      title={t('specialties.title')}
      icon={<LuStethoscope />}
      addLabel={t('specialties.add')}
      createLabel={t('specialties.create')}
      pagesLabel={t('specialties.pages')}
      editLabel={t('specialties.edit')}
      empty={t('specialties.empty')}
      statusLabels={[t('catalog.status.activeFeminine'), t('catalog.status.inactiveFeminine')]}
      queryKey={queryKeys.catalog.specialties}
      load={specialtiesApi.list}
      describe={(item) => ({
        name: item.name,
        details: t('specialties.details', {
          council: item.council,
          minutes: item.appointmentDurationMin,
        }),
      })}
      renderForm={(item, close) => <SpecialtyForm specialty={item} onDone={close} />}
    />
  );
}
