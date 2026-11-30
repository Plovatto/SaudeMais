import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useId, useRef, useState, type KeyboardEvent, type RefCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Spinner } from '@components/ui';
import type { IcdCode } from '@components/clinical-lists/clinical-types';
import { useDebouncedValue } from '@hooks/useDebouncedValue';
import { cx } from '@lib/cx';
import { queryKeys } from '@lib/query-keys';
import { searchIcdCodes } from './clinical-api';

const MIN_SEARCH = 2;
const SEARCH_DELAY_MS = 250;
const FIVE_MINUTES = 5 * 60_000;

export interface IcdComboboxProps {
  value: IcdCode | null;
  onChange: (code: IcdCode | null) => void;
  error?: string | undefined;
  inputRef?: RefCallback<HTMLInputElement> | undefined;
}

export function IcdCombobox({ value, onChange, error, inputRef: fieldRef }: IcdComboboxProps) {
  const { t } = useTranslation('clinicalLists');
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState('');
  const [active, setActive] = useState(0);
  const search = useDebouncedValue(term.trim(), SEARCH_DELAY_MS);
  const enabled = search.length >= MIN_SEARCH;
  const query = useQuery({
    queryKey: queryKeys.doctor.icdSearch(search),
    queryFn: ({ signal }) => searchIcdCodes(search, signal),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: FIVE_MINUTES,
  });
  const options = enabled && term.trim().length >= MIN_SEARCH ? (query.data?.items ?? []) : [];
  const optionId = (index: number) => `${listId}-${index}`;

  const choose = (code: IcdCode) => {
    onChange(code);
    setTerm('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (options.length === 0) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setTerm('');
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => (current + step + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const option = options[active];
      if (option) choose(option);
    }
  };

  if (value) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-text text-sm font-medium">{t('form.icd')}</span>
        <div className="rounded-tile border-border bg-surface-muted motion-safe:animate-fade flex items-center gap-3 border p-3">
          <span className="bg-role-soft text-role-text rounded-md px-2 py-1 text-xs font-semibold tabular-nums">
            {value.code}
          </span>
          <span className="text-text min-w-0 flex-1 text-sm break-words">{value.name}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(null);
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
          >
            {t('icd.change')}
          </Button>
        </div>
      </div>
    );
  }

  const status = !enabled
    ? t('icd.hint')
    : query.isError
      ? t('icd.error')
      : query.isPending
        ? t('icd.loading')
        : options.length === 0
          ? t('icd.empty')
          : t('icd.count', { count: query.data.total });

  return (
    <div className="flex flex-col gap-2">
      <Input
        ref={(node) => {
          inputRef.current = node;
          fieldRef?.(node);
        }}
        type="search"
        label={t('form.icd')}
        hint={t('icd.inputHint')}
        role="combobox"
        aria-expanded={options.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={options.length > 0 ? optionId(active) : undefined}
        autoComplete="off"
        value={term}
        error={error}
        onChange={(event) => {
          setTerm(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      <p className="text-text-muted flex items-center gap-2 text-xs" aria-live="polite">
        {enabled && query.isFetching && <Spinner className="size-3.5" />}
        {status}
      </p>
      <ul
        id={listId}
        role="listbox"
        aria-label={t('icd.results')}
        className={cx(
          'rounded-tile border-border divide-border max-h-64 divide-y overflow-y-auto border',
          options.length === 0 && 'hidden',
        )}
      >
        {options.map((option, index) => (
          <li
            key={option.id}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            className={cx(
              'flex cursor-pointer items-baseline gap-3 px-3 py-2.5 text-sm',
              index === active ? 'bg-role-soft' : 'can-hover:bg-surface-muted',
            )}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActive(index)}
            onClick={() => choose(option)}
          >
            <span className="text-role-text w-12 shrink-0 font-semibold tabular-nums">{option.code}</span>
            <span className="text-text min-w-0 break-words">{option.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
