import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuBuilding2, LuFlaskConical } from 'react-icons/lu';
import { ActiveField, FormDropdown } from '@components/forms/FormFields';
import { FormShell } from '@components/forms/FormShell';
import {
  CardAddButton,
  CardFooter,
  Dropdown,
  Input,
  ItemList,
  ListMessage,
  ListSkeleton,
  Pagination,
  QueryError,
  Reveal,
  Swap,
} from '@components/ui';
import { sectionPad } from '@components/ui/styles';
import { usePagedItems } from '@hooks/usePageParam';
import { useSearchParam } from '@hooks/useSearchParam';
import { fetchAllPages } from '@lib/api/page';
import { cx } from '@lib/cx';
import { queryKeys } from '@lib/query-keys';
import { catalogMessages } from './catalog-messages';
import { CatalogRow } from './CatalogRow';
import {
  examTypesApi,
  MAX_PAGE_SIZE,
  offersApi,
  PAGE_SIZE,
  unitsApi,
  type ExamOffer,
  type ExamType,
} from './settings-api';
import { offerSchema } from './settings-schemas';
import { SettingsCard } from './SettingsCard';
import { useCatalogEditor } from '@hooks/useCatalogEditor';
import { useCatalogForm } from './useCatalogForm';

const PAGE_PARAM = 'pagina-ofertas';

interface OfferFormProps {
  unitId: string;
  offer: ExamOffer | null;
  choices: ExamType[];
  onDone: () => void;
}

function OfferForm({ unitId, offer, choices, onDone }: OfferFormProps) {
  const { t } = useTranslation('adminSettings');
  const form = useCatalogForm({
    schema: offerSchema,
    defaultValues: offer
      ? { examTypeId: offer.examTypeId, capacityPerSlot: offer.capacityPerSlot, isActive: offer.isActive }
      : { examTypeId: '', capacityPerSlot: 1, isActive: true },
    fields: ['examTypeId', 'capacityPerSlot'],
    save: ({ examTypeId, ...body }) => offersApi.save(unitId, examTypeId, body),
    invalidate: [[...queryKeys.catalog.offers, unitId], queryKeys.catalog.activeUnits],
    success: t('offers.saved'),
    onDone,
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormShell
      onSubmit={form.onSubmit}
      alert={form.alert}
      submitting={isSubmitting}
      submitDisabled={!offer && choices.length === 0}
      onCancel={onDone}
    >
      {offer ? (
        <Input label={t('offers.examLabel')} value={offer.examTypeName} readOnly />
      ) : choices.length === 0 ? (
        <p className="text-text-secondary text-sm">{t('offers.allOffered')}</p>
      ) : (
        <FormDropdown
          control={form.control}
          name="examTypeId"
          label={t('offers.examLabel')}
          placeholder={t('offers.examPlaceholder')}
          icon={<LuFlaskConical />}
          options={choices.map((examType) => ({
            value: examType.id,
            label: examType.name,
            hint: t('catalog.minutesShort', { minutes: examType.durationMin }),
          }))}
        />
      )}
      <Input
        label={t('offers.capacityLabel')}
        type="number"
        inputMode="numeric"
        placeholder={t('offers.capacityPlaceholder')}
        hint={t('offers.capacityHint')}
        error={errors.capacityPerSlot?.message}
        {...form.register('capacityPerSlot', { valueAsNumber: true })}
      />
      <ActiveField
        control={form.control}
        name="isActive"
        label={t('offers.activeLabel')}
        hint={t('offers.activeHint')}
      />
    </FormShell>
  );
}

const offerKey = (offer: ExamOffer) => offer.examTypeId;

export function OffersSection() {
  const { t } = useTranslation('adminSettings');
  const cardRef = useRef<HTMLElement>(null);
  const [unitId, setUnitId] = useSearchParam('unidade');
  const units = useQuery({
    queryKey: [...queryKeys.catalog.units, 'all'],
    queryFn: ({ signal }) => fetchAllPages((page) => unitsApi.list(page, signal, MAX_PAGE_SIZE)),
  });
  const examTypes = useQuery({
    queryKey: [...queryKeys.catalog.examTypes, 'all'],
    queryFn: ({ signal }) => fetchAllPages((page) => examTypesApi.list(page, signal, MAX_PAGE_SIZE)),
  });
  const offers = useQuery({
    queryKey: [...queryKeys.catalog.offers, unitId],
    queryFn: ({ signal }) => offersApi.list(unitId, signal),
    enabled: unitId !== '',
  });
  const { page, setPage, lastPage, shown } = usePagedItems(offers.data, PAGE_PARAM, PAGE_SIZE);
  const editor = useCatalogEditor<ExamOffer>(cardRef);
  const failed = [units, examTypes, offers].find((query) => query.isError);
  const offered = new Set((offers.data ?? []).map(offerKey));
  const choices = (examTypes.data ?? []).filter((examType) => examType.isActive && !offered.has(examType.id));

  return (
    <SettingsCard
      id="ofertas"
      ref={cardRef}
      title={t('offers.title')}
      action={unitId !== '' && <CardAddButton label={t('offers.offer')} onClick={editor.create} />}
    >
      <div className={cx(sectionPad, 'border-border border-b')}>
        <Dropdown
          label={t('offers.unitLabel')}
          labelHidden
          placeholder={units.isPending ? t('offers.unitsLoading') : t('offers.unitPlaceholder')}
          icon={<LuBuilding2 />}
          value={unitId}
          onChange={(value) => setUnitId(value, { reset: [PAGE_PARAM] })}
          options={(units.data ?? []).map((unit) => ({
            value: unit.id,
            label: unit.name,
            hint: unit.address,
          }))}
        />
      </div>
      <Reveal value={failed}>
        {(query) => (
          <QueryError
            padded
            error={query.error}
            messages={catalogMessages}
            onRetry={() => void query.refetch()}
          />
        )}
      </Reveal>
      <Swap state={unitId === '' ? 'choose' : offers.data ? 'list' : offers.isFetching ? 'loading' : 'none'}>
        {unitId === '' ? (
          <ListMessage>{t('offers.chooseUnit')}</ListMessage>
        ) : shown ? (
          <ItemList
            key={page}
            items={shown}
            keyOf={offerKey}
            empty={t('offers.empty')}
            renderItem={(offer) => (
              <CatalogRow
                icon={<LuFlaskConical />}
                name={offer.examTypeName}
                details={t('offers.capacityDetails', { count: offer.capacityPerSlot })}
                isActive={offer.isActive}
                status={offer.isActive ? t('catalog.status.active') : t('catalog.status.inactive')}
                onEdit={() => editor.edit(offer)}
              />
            )}
          />
        ) : (
          offers.isFetching && <ListSkeleton />
        )}
      </Swap>
      <Reveal value={shown && shown.length > 0 ? true : null}>
        {() => (
          <CardFooter>
            <Pagination
              label={t('offers.pages')}
              page={page}
              totalPages={lastPage}
              onPageChange={(next) => setPage(next)}
            />
          </CardFooter>
        )}
      </Reveal>
      {editor.panel(
        (offer) => (offer ? t('offers.edit', { name: offer.examTypeName }) : t('offers.offer')),
        (offer, close) => (
          <OfferForm unitId={unitId} offer={offer} choices={choices} onDone={close} />
        ),
      )}
    </SettingsCard>
  );
}
