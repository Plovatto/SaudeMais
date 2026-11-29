import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { LuBuilding2, LuFlaskConical } from 'react-icons/lu';
import { ActiveField, FormDropdown } from '@components/forms/FormFields';
import { FormShell } from '@components/forms/FormShell';
import {
  CardFooter,
  Dropdown,
  Input,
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
import { ItemList } from './ItemList';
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
import { CardAddButton, SettingsCard } from './SettingsCard';
import { useCatalogEditor } from './useCatalogEditor';
import { useCatalogForm } from './useCatalogForm';

const OFFER_LABEL = 'Oferecer exame';
const PAGE_PARAM = 'pagina-ofertas';

interface OfferFormProps {
  unitId: string;
  offer: ExamOffer | null;
  choices: ExamType[];
  onDone: () => void;
}

function OfferForm({ unitId, offer, choices, onDone }: OfferFormProps) {
  const form = useCatalogForm({
    schema: offerSchema,
    defaultValues: offer
      ? { examTypeId: offer.examTypeId, capacityPerSlot: offer.capacityPerSlot, isActive: offer.isActive }
      : { examTypeId: '', capacityPerSlot: 1, isActive: true },
    fields: ['examTypeId', 'capacityPerSlot'],
    save: ({ examTypeId, ...body }) => offersApi.save(unitId, examTypeId, body),
    invalidate: [[...queryKeys.catalog.offers, unitId], queryKeys.catalog.activeUnits],
    success: 'Oferta salva.',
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
        <Input label="Exame" value={offer.examTypeName} readOnly />
      ) : choices.length === 0 ? (
        <p className="text-text-secondary text-sm">
          Todos os tipos de exame ativos já são oferecidos nesta unidade.
        </p>
      ) : (
        <FormDropdown
          control={form.control}
          name="examTypeId"
          label="Exame"
          placeholder="Escolha o exame"
          icon={<LuFlaskConical />}
          options={choices.map((examType) => ({
            value: examType.id,
            label: examType.name,
            hint: `${examType.durationMin} min`,
          }))}
        />
      )}
      <Input
        label="Exames ao mesmo tempo"
        type="number"
        inputMode="numeric"
        placeholder="Ex.: 5"
        hint="Quantos exames iguais a unidade faz no mesmo horário, de 1 a 50."
        error={errors.capacityPerSlot?.message}
        {...form.register('capacityPerSlot', { valueAsNumber: true })}
      />
      <ActiveField
        control={form.control}
        name="isActive"
        label="Oferta ativa"
        hint="Desativada, a unidade deixa de receber agendamentos deste exame."
      />
    </FormShell>
  );
}

const offerKey = (offer: ExamOffer) => offer.examTypeId;

export function OffersSection() {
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
      title="Exames por unidade"
      action={unitId !== '' && <CardAddButton label={OFFER_LABEL} onClick={editor.create} />}
    >
      <div className={cx(sectionPad, 'border-border border-b')}>
        <Dropdown
          label="Unidade"
          labelHidden
          placeholder={units.isPending ? 'Carregando unidades…' : 'Escolha a unidade'}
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
          <ListMessage>Escolha uma unidade para ver os exames que ela faz.</ListMessage>
        ) : shown ? (
          <ItemList
            key={page}
            items={shown}
            keyOf={offerKey}
            empty="Nenhum exame oferecido nesta unidade."
            renderItem={(offer) => (
              <CatalogRow
                icon={<LuFlaskConical />}
                name={offer.examTypeName}
                details={`${offer.capacityPerSlot} ao mesmo tempo`}
                isActive={offer.isActive}
                status={offer.isActive ? 'Ativo' : 'Inativo'}
                onEdit={() => editor.edit(offer)}
              />
            )}
          />
        ) : (
          offers.isFetching && <ListSkeleton />
        )}
      </Swap>
      {shown && shown.length > 0 && (
        <CardFooter>
          <Pagination
            label="Páginas de exames da unidade"
            page={page}
            totalPages={lastPage}
            onPageChange={(next) => setPage(next)}
          />
        </CardFooter>
      )}
      {editor.panel(
        (offer) => (offer ? `Editar ${offer.examTypeName}` : OFFER_LABEL),
        (offer, close) => (
          <OfferForm unitId={unitId} offer={offer} choices={choices} onDone={close} />
        ),
      )}
    </SettingsCard>
  );
}
