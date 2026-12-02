import { useTranslation } from 'react-i18next';
import { LuBuilding2, LuMapPin, LuPhone } from 'react-icons/lu';
import { CepField } from '@components/forms/CepField';
import { ActiveField } from '@components/forms/FormFields';
import { FormTabs } from '@components/forms/FormTabs';
import { FormShell } from '@components/forms/FormShell';
import { Input } from '@components/ui';
import { WEEKDAYS } from '@constants/weekdays';
import { i18n } from '@lib/i18n';
import { formatPhone } from '@lib/phone';
import { queryKeys } from '@lib/query-keys';
import { fromMinutes, toMinutes } from '@lib/time-of-day';
import { formatAddress } from '@lib/viacep';
import { CatalogCard } from './CatalogCard';
import { HoursEditor } from './HoursEditor';
import { unitsApi, type Unit } from './settings-api';
import { unitSchema, type UnitValues } from './settings-schemas';
import { TranslationFields } from './TranslationFields';
import { useCatalogForm } from './useCatalogForm';
import { useContentTranslations, type ContentTranslations } from './useContentTranslations';

const TRANSLATED = ['name'] as const;

function valuesOf(unit: Unit | null, translation: ContentTranslations<'name'>): UnitValues {
  return {
    name: translation.main('name', unit?.name ?? ''),
    address: unit?.address ?? '',
    phone: unit ? formatPhone(unit.phone) : '',
    hours: WEEKDAYS.map((_weekday, weekday) => {
      const day = unit?.hours.find((entry) => entry.weekday === weekday);
      return day
        ? { open: true, start: fromMinutes(day.openMin), end: fromMinutes(day.closeMin) }
        : { open: false, start: '08:00', end: '18:00' };
    }),
    isActive: unit?.isActive ?? true,
    translations: translation.defaults,
  };
}

function toBody<V extends Pick<UnitValues, 'hours'>>({ hours, ...values }: V) {
  return {
    ...values,
    hours: hours.flatMap((day, weekday) =>
      day.open ? [{ weekday, openMin: toMinutes(day.start), closeMin: toMinutes(day.end) }] : [],
    ),
  };
}

function UnitForm({ unit, onDone }: { unit: Unit | null; onDone: () => void }) {
  const { t } = useTranslation(['adminSettings', 'common']);
  const translation = useContentTranslations(unit, TRANSLATED);
  const form = useCatalogForm({
    schema: unitSchema,
    defaultValues: valuesOf(unit, translation),
    fields: ['name', 'address', 'phone'],
    aliases: translation.aliases,
    editing: unit !== null,
    pendingChanges: translation.hasKept,
    save: (values, dirty) =>
      unitsApi.save(unit?.id ?? null, toBody(translation.withTranslations(values, dirty)), dirty),
    invalidate: [
      queryKeys.catalog.units,
      queryKeys.catalog.activeUnits,
      queryKeys.adminUsers.all,
      queryKeys.doctorSchedule,
    ],
    success: unit ? t('units.updated') : t('units.created'),
    onDone,
  });
  const { errors, isSubmitting, submitCount, dirtyFields } = form.formState;
  return (
    <FormShell
      onSubmit={form.onSubmit}
      alert={form.alert}
      submitting={isSubmitting}
      onCancel={onDone}
      submitDisabled={form.unchanged}
    >
      <FormTabs
        id="unit-form"
        label={t('units.formTabs')}
        attempt={submitCount}
        tabs={[
          {
            value: 'dados',
            label: t('units.tabData'),
            invalid: Boolean(errors.name ?? errors.address ?? errors.phone ?? errors.translations),
            content: (
              <>
                <Input
                  label={t('catalog.name')}
                  placeholder={t('units.namePlaceholder')}
                  autoComplete="off"
                  {...translation.mainProps('name', dirtyFields.name)}
                  error={errors.name?.message}
                  {...form.register('name')}
                />
                <CepField
                  onFound={(found) =>
                    form.setValue('address', formatAddress(found), {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                />
                <Input
                  label={t('units.addressLabel')}
                  placeholder={t('units.addressPlaceholder')}
                  autoComplete="off"
                  icon={<LuMapPin />}
                  error={errors.address?.message}
                  {...form.register('address')}
                />
                <Input
                  label={t('common:fields.phone')}
                  type="tel"
                  inputMode="tel"
                  placeholder={t('units.phonePlaceholder')}
                  icon={<LuPhone />}
                  error={errors.phone?.message}
                  {...form.register('phone')}
                />
                <TranslationFields
                  control={form.control}
                  translation={translation}
                  fields={[{ name: 'name', label: t('catalog.name'), maxLength: 80 }]}
                />
                {unit && (
                  <ActiveField
                    control={form.control}
                    name="isActive"
                    label={t('units.activeLabel')}
                    hint={t('catalog.inactiveHint.feminine')}
                  />
                )}
              </>
            ),
          },
          {
            value: 'horarios',
            label: t('units.tabHours'),
            invalid: Boolean(errors.hours),
            content: <HoursEditor control={form.control} register={form.register} errors={errors} />,
          },
        ]}
      />
    </FormShell>
  );
}

const openDays = (unit: Unit) => {
  const count = unit.hours.length;
  return count === 0
    ? i18n.t('adminSettings:units.noHours')
    : i18n.t('adminSettings:units.openDays', { count });
};

export function UnitsSection() {
  const { t } = useTranslation('adminSettings');
  return (
    <CatalogCard<Unit>
      id="unidades"
      title={t('units.title')}
      icon={<LuBuilding2 />}
      addLabel={t('units.add')}
      createLabel={t('units.create')}
      pagesLabel={t('units.pages')}
      editLabel={t('units.edit')}
      empty={t('units.empty')}
      statusLabels={[t('catalog.status.activeFeminine'), t('catalog.status.inactiveFeminine')]}
      queryKey={queryKeys.catalog.units}
      load={unitsApi.list}
      describe={(item) => ({
        name: item.name,
        details: t('units.details', { address: item.address, days: openDays(item) }),
      })}
      renderForm={(item, close) => <UnitForm unit={item} onDone={close} />}
    />
  );
}
