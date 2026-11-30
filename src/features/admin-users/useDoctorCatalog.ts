import { useQuery } from '@tanstack/react-query';
import { i18n } from '@lib/i18n';
import { apiFetch } from '@lib/api/api-fetch';
import { queryKeys } from '@lib/query-keys';
import { useActiveSpecialties, useActiveUnits } from '@hooks/useActiveCatalog';
import type { AdminUserDetail } from './users-api';

interface Choice {
  id: string;
  name: string;
}

interface SpecialtyChoice extends Choice {
  council: string;
  active: boolean;
}

const inactiveName = (name: string) => i18n.t('adminUsers:doctor.inactiveOption', { name });

const withCurrent = (active: Choice[], current: Choice | undefined): Choice[] =>
  current && !active.some((item) => item.id === current.id)
    ? [...active, { id: current.id, name: inactiveName(current.name) }]
    : active;

export function useDoctorCatalog(profile: AdminUserDetail['doctorProfile']) {
  const specialties = useActiveSpecialties();
  const units = useActiveUnits();
  const limit = useQuery({
    queryKey: queryKeys.catalog.policy,
    queryFn: ({ signal }) => apiFetch('get', '/api/admin/policy', { signal }),
    select: (policy) => policy.maxDoctorSpecialties,
  });
  const active: SpecialtyChoice[] = (specialties.data ?? []).map(({ id, name, council }) => ({
    id,
    name,
    council,
    active: true,
  }));
  const kept: SpecialtyChoice[] = (profile?.specialties ?? [])
    .filter((item) => !active.some((choice) => choice.id === item.id))
    .map(({ id, name, council }) => ({ id, name: inactiveName(name), council, active: false }));
  const choices = [...active, ...kept];
  return {
    specialties: choices,
    units: withCurrent(
      units.data ?? [],
      profile ? { id: profile.unitId, name: profile.unitName } : undefined,
    ),
    councilOf: (specialtyId: string) => choices.find((item) => item.id === specialtyId)?.council,
    specialtyLimit: limit.data,
    loading: specialties.isPending || units.isPending,
    error: specialties.error ?? units.error,
  };
}

export type DoctorCatalog = ReturnType<typeof useDoctorCatalog>;
