import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '@lib/api/catalog-api';
import { MINUTE_MS } from '@lib/date';
import { queryKeys } from '@lib/query-keys';

const CATALOG_STALE_TIME = 10 * MINUTE_MS;

const onlyActive = <T extends { isActive: boolean }>(items: T[]) => items.filter((item) => item.isActive);

export function useActiveSpecialties() {
  return useQuery({
    queryKey: queryKeys.catalog.activeSpecialties,
    queryFn: ({ signal }) => catalogApi.specialties(signal),
    select: onlyActive,
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useActiveUnits(examTypeId?: string) {
  return useQuery({
    queryKey: queryKeys.catalog.activeUnitsFor(examTypeId ?? ''),
    queryFn: ({ signal }) => catalogApi.units(examTypeId, signal),
    select: onlyActive,
    enabled: examTypeId !== '',
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useActiveExamTypes() {
  return useQuery({
    queryKey: queryKeys.catalog.activeExamTypes,
    queryFn: ({ signal }) => catalogApi.examTypes(signal),
    select: onlyActive,
    staleTime: CATALOG_STALE_TIME,
  });
}
