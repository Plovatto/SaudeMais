import { useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { addressLanguage, canonicalSearchParams, localizedSearchParams } from '@config/site';

export interface SetOptions {
  replace?: boolean;
  reset?: readonly string[];
}

type ParamsUpdate = (current: URLSearchParams) => URLSearchParams;

export function useQueryParams() {
  const [raw, setRaw] = useSearchParams();
  const language = addressLanguage(useLocation().pathname);
  const params = useMemo(() => canonicalSearchParams(raw), [raw]);
  const setParams = useCallback(
    (update: ParamsUpdate, { replace = false }: Pick<SetOptions, 'replace'> = {}) =>
      setRaw((current) => localizedSearchParams(update(canonicalSearchParams(current)), language), {
        replace,
      }),
    [setRaw, language],
  );
  return [params, setParams] as const;
}

export function useSetSearchParams() {
  const [, setParams] = useQueryParams();
  return useCallback(
    (values: Record<string, string>, { replace = false, reset = [] }: SetOptions = {}) => {
      setParams(
        (current) => {
          const updated = new URLSearchParams(current);
          for (const key of reset) updated.delete(key);
          for (const [key, value] of Object.entries(values)) {
            if (value === '') updated.delete(key);
            else updated.set(key, value);
          }
          return updated;
        },
        { replace },
      );
    },
    [setParams],
  );
}

export function useSearchParam(name: string, fallback = '') {
  const [params] = useQueryParams();
  const setParams = useSetSearchParams();
  const value = params.get(name) ?? fallback;
  const setValue = useCallback(
    (next: string, options?: SetOptions) => setParams({ [name]: next === fallback ? '' : next }, options),
    [fallback, name, setParams],
  );
  return [value, setValue] as const;
}

export function useChoiceParam<T extends string>(name: string, choices: readonly [T, ...T[]]) {
  const [raw, setRaw] = useSearchParam(name, choices[0]);
  const value = choices.find((choice) => choice === raw) ?? choices[0];
  const setValue: (next: T, options?: SetOptions) => void = setRaw;
  return [value, setValue] as const;
}
