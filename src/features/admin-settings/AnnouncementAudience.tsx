import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Controller, useWatch, type Control } from 'react-hook-form';
import { LuUsers } from 'react-icons/lu';
import { AnnouncementCard } from '@components/announcements/AnnouncementCard';
import { AnimatedNumber, CheckChips, Reveal } from '@components/ui';
import { overline } from '@components/ui/styles';
import { useActiveSpecialties, useActiveUnits } from '@hooks/useActiveCatalog';
import { SEARCH_DELAY_MS, useDebouncedValue } from '@hooks/useDebouncedValue';
import { cx } from '@lib/cx';
import { queryKeys } from '@lib/query-keys';
import { announcementsApi } from './settings-api';
import type { AnnouncementValues } from './settings-schemas';

type Role = AnnouncementValues['audienceRoles'][number];

export const MIN_REPORTED_PATIENTS = 5;

export const reachesPeople = (roles: readonly Role[]) => roles.some((role) => role !== 'admin');

type TargetKind = 'units' | 'specialties';

const TARGET_FIELDS = { units: 'audienceUnitIds', specialties: 'audienceSpecialtyIds' } as const;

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

function TargetChips({ control, kind }: { control: Control<AnnouncementValues>; kind: TargetKind }) {
  const { t } = useTranslation('adminSettings');
  const namesOf = useTargetNames();
  const units = useActiveUnits();
  const specialties = useActiveSpecialties();
  const items = (kind === 'units' ? units.data : specialties.data) ?? [];
  return (
    <Controller
      control={control}
      name={TARGET_FIELDS[kind]}
      render={({ field, fieldState }) => {
        const missing = field.value.filter((id) => !items.some((item) => item.id === id));
        const extra = namesOf(kind, missing).map((label, index) => ({ value: missing[index] ?? '', label }));
        return (
          <CheckChips
            ref={field.ref}
            legend={t(`announcements.legend.${kind}`)}
            options={[...items.map(({ id, name }) => ({ value: id, label: name })), ...extra]}
            values={field.value}
            onValuesChange={field.onChange}
            error={fieldState.error?.message}
          />
        );
      }}
    />
  );
}

function AudienceTargets({ control }: { control: Control<AnnouncementValues> }) {
  const { t } = useTranslation('adminSettings');
  return (
    <div className="flex flex-col gap-4">
      <p className="text-text-muted text-xs">{t('announcements.targetsHint')}</p>
      <TargetChips control={control} kind="units" />
      <TargetChips control={control} kind="specialties" />
    </div>
  );
}

function ReachEstimate({ control }: { control: Control<AnnouncementValues> }) {
  const { t } = useTranslation('adminSettings');
  const [audienceRoles, audienceUnitIds, audienceSpecialtyIds] = useWatch({
    control,
    name: ['audienceRoles', 'audienceUnitIds', 'audienceSpecialtyIds'],
  });
  const settled = useDebouncedValue(
    JSON.stringify({ audienceRoles, audienceUnitIds, audienceSpecialtyIds }),
    SEARCH_DELAY_MS,
  );
  const audience = JSON.parse(settled) as Pick<
    AnnouncementValues,
    'audienceRoles' | 'audienceUnitIds' | 'audienceSpecialtyIds'
  >;
  const ready = audience.audienceRoles.length > 0;
  const query = useQuery({
    queryKey: queryKeys.announcements.reach(audience),
    queryFn: ({ signal }) => announcementsApi.reach(audience, signal),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
  const users = ready ? query.data?.users : undefined;
  return (
    <p
      role="status"
      className={cx(
        'bg-surface-muted text-text-secondary flex min-h-9 items-center gap-2 rounded-[10px] px-3 py-2 text-[0.8125rem] transition-opacity duration-(--duration-base)',
        query.isFetching && 'opacity-60',
      )}
    >
      <LuUsers aria-hidden className="text-text-muted size-4 shrink-0" />
      {users === undefined ? (
        t(ready && query.isError ? 'announcements.reach.failed' : 'announcements.reach.idle')
      ) : (
        <span>
          {t('announcements.reach.label')}{' '}
          {users === null ? (
            <strong className="text-text font-semibold">
              {t('announcements.reach.few', { value: MIN_REPORTED_PATIENTS })}
            </strong>
          ) : (
            <>
              <strong className="text-text font-semibold">
                <AnimatedNumber value={users} />
              </strong>{' '}
              {t('announcements.reach.people', { count: users })}
            </>
          )}
        </span>
      )}
    </p>
  );
}

export function AnnouncementAudience({ control }: { control: Control<AnnouncementValues> }) {
  const roles = useWatch({ control, name: 'audienceRoles' });
  return (
    <>
      <Reveal value={reachesPeople(roles) || null}>{() => <AudienceTargets control={control} />}</Reveal>
      <ReachEstimate control={control} />
    </>
  );
}

export function AnnouncementPreview({ control }: { control: Control<AnnouncementValues> }) {
  const { t } = useTranslation('adminSettings');
  const [title, body, severity] = useWatch({ control, name: ['title', 'body', 'severity'] });
  return (
    <div className="flex flex-col gap-2">
      <p aria-hidden className={overline}>
        {t('announcements.preview')}
      </p>
      <AnnouncementCard
        label={t('announcements.previewLabel')}
        announcement={{
          title: title.trim() || t('announcements.previewTitle'),
          body: body.trim() || t('announcements.previewBody'),
          severity,
        }}
      />
    </div>
  );
}
