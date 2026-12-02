import { useQuery } from '@tanstack/react-query';
import { useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMapPin, LuSearch } from 'react-icons/lu';
import { Button, Dialog, Dropdown, Input, ItemList, ListRow, ListSkeleton, QueryError } from '@components/ui';
import { UFS } from '@constants/ufs';
import { queryKeys } from '@lib/query-keys';
import { MIN_SEARCH_LENGTH, searchAddresses, type AddressSearch, type CepAddress } from '@lib/viacep';

const UF_OPTIONS = UFS.map((uf) => ({ value: uf, label: uf }));

const NO_SEARCH: AddressSearch = { uf: '', city: '', street: '' };

const isLongEnough = (value: string) => value.trim().length >= MIN_SEARCH_LENGTH;

function SearchBody({ onPick }: { onPick: (address: CepAddress) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(NO_SEARCH);
  const [submitted, setSubmitted] = useState(NO_SEARCH);
  const ready = draft.uf !== '' && isLongEnough(draft.city) && isLongEnough(draft.street);
  const query = useQuery({
    queryKey: queryKeys.address.search(submitted),
    queryFn: ({ signal }) => searchAddresses(submitted, signal),
    enabled: submitted.uf !== '',
    staleTime: Infinity,
  });
  const search = () => {
    if (ready) setSubmitted({ uf: draft.uf, city: draft.city.trim(), street: draft.street.trim() });
  };
  const change = (field: keyof AddressSearch) => (value: string) =>
    setDraft((current) => ({ ...current, [field]: value }));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    search();
  };
  return (
    <div className="flex flex-col gap-4">
      <div role="search" onKeyDown={onKeyDown} className="flex flex-col gap-4">
        <Dropdown
          label={t('address.uf')}
          placeholder={t('address.ufPlaceholder')}
          options={UF_OPTIONS}
          value={draft.uf}
          onChange={change('uf')}
        />
        <Input
          label={t('address.city')}
          autoComplete="off"
          value={draft.city}
          onChange={(event) => change('city')(event.target.value)}
        />
        <Input
          label={t('address.street')}
          autoComplete="off"
          hint={t('address.searchHint')}
          value={draft.street}
          onChange={(event) => change('street')(event.target.value)}
        />
        <Button icon={<LuSearch />} disabled={!ready} loading={query.isFetching} onClick={search}>
          {t('address.search')}
        </Button>
      </div>
      {submitted.uf !== '' &&
        (query.isError ? (
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        ) : query.data ? (
          <section aria-label={t('address.results')} aria-live="polite" className="max-h-72 overflow-y-auto">
            <ItemList
              items={query.data}
              keyOf={(item) => `${item.cep}-${item.street}-${item.neighborhood}`}
              empty={t('address.noResults')}
              renderItem={(item) => (
                <ListRow
                  leading={<LuMapPin aria-hidden className="text-text-muted size-4 shrink-0" />}
                  title={item.street || item.city}
                  meta={[item.neighborhood, `${item.city} - ${item.uf}`, item.cep]
                    .filter(Boolean)
                    .join(' · ')}
                  onClick={() => onPick(item)}
                />
              )}
            />
          </section>
        ) : (
          <ListSkeleton />
        ))}
    </div>
  );
}

export interface CepSearchDialogProps {
  open: boolean;
  onClose: () => void;
  onPick: (address: CepAddress) => void;
}

export function CepSearchDialog({ open, onClose, onPick }: CepSearchDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('address.searchTitle')}
      description={t('address.searchDescription')}
      icon={<LuMapPin />}
    >
      {open && <SearchBody onPick={onPick} />}
    </Dialog>
  );
}
