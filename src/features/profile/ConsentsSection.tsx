import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { LuFileText, LuShieldCheck } from 'react-icons/lu';
import type { IconType } from 'react-icons';
import { QueryError, SectionCard, SettingRow, Skeleton, Swap, TextLink } from '@components/ui';
import { tile } from '@components/ui/styles';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { formatCivilDate, formatDate } from '@lib/date';
import { queryKeys } from '@lib/query-keys';
import { queryState } from '@lib/query-state';
import { listConsents, type Consents } from './profile-api';

const DOCUMENTS = [
  { key: 'terms', path: '/termos', icon: LuFileText },
  { key: 'privacy', path: '/privacidade', icon: LuShieldCheck },
] as const satisfies readonly { key: string; path: string; icon: IconType }[];

function acceptanceText(t: TFunction<'privacy'>, consents: Consents) {
  const latest = consents.acceptances[0];
  const current = formatDate(consents.currentVersion);
  if (!latest) return t('consents.notRecorded', { version: current });
  const accepted = t('consents.accepted', {
    version: formatDate(latest.version),
    date: formatCivilDate(latest.acceptedAt),
  });
  return latest.version === consents.currentVersion
    ? accepted
    : `${accepted}. ${t('consents.outdated', { version: current })}`;
}

export function ConsentsSection() {
  const { t } = useTranslation('privacy');
  const localize = useLocalizedPath();
  const query = useQuery({ queryKey: queryKeys.consents, queryFn: ({ signal }) => listConsents(signal) });
  const state = queryState(query, query.data);

  return (
    <SectionCard title={t('consents.title')} aria-busy={query.isPending}>
      <Swap state={state}>
        {query.data ? (
          <ul className="-my-2 flex flex-col">
            {DOCUMENTS.map(({ key, path, icon: Icon }) => (
              <SettingRow
                key={key}
                as="li"
                className="border-border gap-4 py-3.5 not-first:border-t"
                leading={
                  <span aria-hidden className={tile}>
                    <Icon />
                  </span>
                }
                title={t(`consents.${key}`)}
                meta={acceptanceText(t, query.data)}
                trailing={
                  <TextLink to={localize(path)} newTab className="shrink-0 text-[0.8125rem] font-semibold">
                    {t('consents.read')}
                    <span className="sr-only"> {t(`consents.${key}`)}</span>
                  </TextLink>
                }
              />
            ))}
          </ul>
        ) : query.isError ? (
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <Skeleton className="h-28" />
        )}
      </Swap>
    </SectionCard>
  );
}
