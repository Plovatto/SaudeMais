import { useTranslation } from 'react-i18next';
import { useActiveSpecialties, useActiveUnits } from '@hooks/useActiveCatalog';
import type { AnnouncementValues } from './settings-schemas';

type Role = AnnouncementValues['audienceRoles'][number];

export const MIN_REPORTED_PATIENTS = 5;

export const reachesPeople = (roles: readonly Role[]) => roles.some((role) => role !== 'admin');

export type TargetKind = 'units' | 'specialties';

export const TARGET_FIELDS = { units: 'audienceUnitIds', specialties: 'audienceSpecialtyIds' } as const;

export function useTargetNames() {
  const { t } = useTranslation('adminSettings');
  const units = useActiveUnits();
  const specialties = useActiveSpecialties();
  const catalogs = { units: units.data ?? [], specialties: specialties.data ?? [] };
  return (kind: TargetKind, ids: readonly string[]) =>
    ids.map(
      (id) => catalogs[kind].find((item) => item.id === id)?.name ?? t(`announcements.inactive.${kind}`),
    );
}
