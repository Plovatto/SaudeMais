import { useTranslation } from 'react-i18next';
import { LuFlaskConical } from 'react-icons/lu';
import { ActiveField, FormDropdown } from '@components/forms/FormFields';
import { FormShell } from '@components/forms/FormShell';
import { Input, Textarea } from '@components/ui';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';
import { queryKeys } from '@lib/query-keys';
import { CatalogCard } from './CatalogCard';
import { examTypesApi, type ExamType } from './settings-api';
import { examTypeSchema, type ExamTypeValues } from './settings-schemas';
import { useCatalogForm } from './useCatalogForm';

const KINDS = ['lab', 'imaging'] as const satisfies readonly ExamType['kind'][];

const KIND_LABELS: Readonly<Record<ExamType['kind'], string>> = liveLabels({}, KINDS, (kind) =>
  i18n.t(`adminSettings:examTypes.kind.${kind}`),
);

const KIND_OPTIONS = KINDS.map((value) =>
  liveLabels({ value }, ['label', 'hint'] as const, (key) =>
    key === 'label' ? KIND_LABELS[value] : i18n.t(`adminSettings:examTypes.kindHint.${value}`),
  ),
);

const valuesOf = (examType: ExamType | null): ExamTypeValues => ({
  code: examType?.code ?? '',
  name: examType?.name ?? '',
  kind: examType?.kind ?? 'lab',
  durationMin: examType?.durationMin ?? 15,
  preparationNotes: examType?.preparationNotes ?? '',
  isActive: examType?.isActive ?? true,
});

const toBody = ({ preparationNotes, ...values }: ExamTypeValues) => ({
  ...values,
  preparationNotes: preparationNotes === '' ? null : preparationNotes,
});

function ExamTypeForm({ examType, onDone }: { examType: ExamType | null; onDone: () => void }) {
  const { t } = useTranslation('adminSettings');
  const form = useCatalogForm({
    schema: examTypeSchema,
    defaultValues: valuesOf(examType),
    fields: ['code', 'name', 'kind', 'durationMin', 'preparationNotes'],
    save: (values) => examTypesApi.save(examType?.id ?? null, toBody(values)),
    invalidate: [
      queryKeys.catalog.examTypes,
      queryKeys.catalog.activeExamTypes,
      queryKeys.catalog.offers,
      queryKeys.catalog.activeUnits,
    ],
    success: examType ? t('examTypes.updated') : t('examTypes.created'),
    onDone,
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormShell onSubmit={form.onSubmit} alert={form.alert} submitting={isSubmitting} onCancel={onDone}>
      <Input
        label={t('catalog.name')}
        placeholder={t('examTypes.namePlaceholder')}
        autoComplete="off"
        error={errors.name?.message}
        {...form.register('name')}
      />
      <Input
        label={t('examTypes.codeLabel')}
        placeholder={t('examTypes.codePlaceholder')}
        hint={t('examTypes.codeHint')}
        autoComplete="off"
        error={errors.code?.message}
        {...form.register('code')}
      />
      <FormDropdown
        control={form.control}
        name="kind"
        label={t('examTypes.kindLabel')}
        placeholder={t('examTypes.kindPlaceholder')}
        options={KIND_OPTIONS}
      />
      <Input
        label={t('examTypes.durationLabel')}
        type="number"
        inputMode="numeric"
        step={5}
        placeholder={t('catalog.exampleDuration')}
        hint={t('examTypes.durationHint')}
        error={errors.durationMin?.message}
        {...form.register('durationMin', { valueAsNumber: true })}
      />
      <Textarea
        label={t('examTypes.notesLabel')}
        placeholder={t('examTypes.notesPlaceholder')}
        hint={t('examTypes.notesHint')}
        error={errors.preparationNotes?.message}
        {...form.register('preparationNotes')}
      />
      {examType && (
        <ActiveField
          control={form.control}
          name="isActive"
          label={t('examTypes.activeLabel')}
          hint={t('catalog.inactiveHint.masculine')}
        />
      )}
    </FormShell>
  );
}

export function ExamTypesSection() {
  const { t } = useTranslation('adminSettings');
  return (
    <CatalogCard<ExamType>
      id="exames"
      title={t('examTypes.title')}
      icon={<LuFlaskConical />}
      addLabel={t('examTypes.add')}
      createLabel={t('examTypes.create')}
      pagesLabel={t('examTypes.pages')}
      editLabel={t('examTypes.edit')}
      empty={t('examTypes.empty')}
      statusLabels={[t('catalog.status.active'), t('catalog.status.inactive')]}
      queryKey={queryKeys.catalog.examTypes}
      load={examTypesApi.list}
      describe={(item) => ({
        name: item.name,
        details: t('examTypes.details', {
          kind: KIND_LABELS[item.kind],
          minutes: item.durationMin,
          code: item.code,
        }),
      })}
      renderForm={(item, close) => <ExamTypeForm examType={item} onDone={close} />}
    />
  );
}
