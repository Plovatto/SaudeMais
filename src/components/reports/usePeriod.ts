import { useSearchParams } from 'react-router';
import { useSetSearchParams } from '@hooks/useSearchParam';
import { isPresetOf, matchPresetOf, periodOf, type PeriodConfig } from './report-periods';
import type { Period } from './reports-api';

export function usePeriod<T extends string>(config: PeriodConfig<T>) {
  const [params] = useSearchParams();
  const setParams = useSetSearchParams();
  const chosen = params.get('periodo');
  const from = params.get('de') ?? '';
  const to = params.get('ate') ?? '';
  const custom = !isPresetOf(config, chosen) && (from !== '' || to !== '');
  const preset = isPresetOf(config, chosen) ? chosen : custom ? undefined : config.fallback;
  const period = preset ? periodOf(config, preset) : { from, to };
  const selected = preset ?? matchPresetOf(config, period);
  const setPreset = (next: T) =>
    setParams({ periodo: next === config.fallback ? '' : next, de: '', ate: '' }, { replace: true });
  const setPeriod = (next: Period) => setParams({ periodo: '', de: next.from, ate: next.to });
  return { period, preset: selected, setPreset, setPeriod };
}
