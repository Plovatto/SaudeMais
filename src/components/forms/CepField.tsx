import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuMapPin, LuSearch } from 'react-icons/lu';
import { Button, Input, Spinner } from '@components/ui';
import { cepDigits, formatCep, isCompleteCep } from '@lib/cep';
import { maskInput } from '@lib/input-mask';
import { queryKeys } from '@lib/query-keys';
import { findByCep, type CepAddress } from '@lib/viacep';
import { CepSearchDialog } from './CepSearchDialog';

export interface CepFieldProps {
  onFound: (address: CepAddress) => void;
}

export function CepField({ onFound }: CepFieldProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const filled = useRef('');
  const [value, setValue] = useState('');
  const [searching, setSearching] = useState(false);
  const query = useQuery({
    queryKey: queryKeys.address.cep(cepDigits(value)),
    queryFn: ({ signal }) => findByCep(value, signal),
    enabled: isCompleteCep(value),
    staleTime: Infinity,
  });
  const apply = (address: CepAddress) => {
    filled.current = address.cep;
    onFound(address);
  };
  const fill = useEffectEvent(apply);
  useEffect(() => {
    if (query.data && query.data.cep !== filled.current) fill(query.data);
  }, [query.data]);
  const error =
    query.isError && query.data === undefined
      ? t('address.cepFailed')
      : query.data === null
        ? t('address.cepNotFound')
        : undefined;
  return (
    <div>
      <Input
        label={t('address.cep')}
        inputMode="numeric"
        autoComplete="postal-code"
        placeholder={t('address.cepPlaceholder')}
        hint={t('address.cepHint')}
        icon={<LuMapPin />}
        end={
          <span className="flex shrink-0 items-center gap-2 pe-1.5">
            {query.isFetching && <Spinner className="text-text-muted" />}
            <Button
              variant="ghost"
              size="sm"
              icon={<LuSearch />}
              aria-haspopup="dialog"
              className="text-role-text"
              onClick={() => setSearching(true)}
            >
              {t('address.dontKnowCep')}
            </Button>
          </span>
        }
        error={error}
        aria-busy={query.isFetching}
        value={value}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
        }}
        onChange={(event) => {
          maskInput(event.target, cepDigits, formatCep);
          setValue(event.target.value);
          if (!isCompleteCep(event.target.value)) filled.current = '';
        }}
      />
      <CepSearchDialog
        open={searching}
        onClose={() => setSearching(false)}
        onPick={(address) => {
          setValue(address.cep);
          queryClient.setQueryData(queryKeys.address.cep(cepDigits(address.cep)), address);
          apply(address);
          setSearching(false);
        }}
      />
    </div>
  );
}
