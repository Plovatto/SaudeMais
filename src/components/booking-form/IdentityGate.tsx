import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { LuArrowRight, LuIdCard } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import { ButtonLink, Card, EmptyState, Skeleton, StatusChip, Swap, staggerChildren } from '@components/ui';
import { profileUrl } from '@constants/areas';
import { sessionQuery, useCurrentUser } from '@lib/auth/useSession';
import { cx } from '@lib/cx';
import { identityReturnState } from '@lib/identity-return';

export interface IdentityGateProps {
  title: string;
  children: ReactNode;
}

export function IdentityGate({ title, children }: IdentityGateProps) {
  const { t } = useTranslation('identity');
  const user = useCurrentUser();
  const { pathname, search } = useLocation();
  const queryClient = useQueryClient();
  const fetching = useIsFetching({ queryKey: sessionQuery.queryKey }) > 0;
  const refreshing = fetching && queryClient.getQueryState(sessionQuery.queryKey)?.isInvalidated === true;
  const missing = [
    user.cpf === null && t('fields.cpf'),
    user.sex === null && t('fields.sex'),
    user.birthDate === null && t('fields.birthDate'),
  ].filter((label) => label !== false);
  return (
    <Swap state={user.identityComplete ? 'ready' : refreshing ? 'loading' : 'gate'}>
      {user.identityComplete ? (
        children
      ) : refreshing ? (
        <div aria-busy="true" className="flex flex-col gap-4 lg:gap-5">
          <PageHeader title={title} />
          <Skeleton className="h-72" />
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:gap-5">
          <PageHeader title={title} />
          <Card as="section" aria-label={t('gate.title')} className="mx-auto w-full max-w-xl">
            <EmptyState
              icon={<LuIdCard />}
              title={t('gate.title')}
              description={t('gate.description')}
              action={
                <div className="flex flex-col items-center gap-5">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-text-muted text-xs">{t('gate.missing')}</p>
                    <ul className={cx('flex flex-wrap justify-center gap-1.5', staggerChildren('rise', 2))}>
                      {missing.map((label) => (
                        <li key={label}>
                          <StatusChip tone="warning">{label}</StatusChip>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <ButtonLink
                    to={profileUrl('patient')}
                    state={identityReturnState(`${pathname}${search}`)}
                    variant="primary"
                    size="lg"
                  >
                    {t('gate.action')}
                    <LuArrowRight aria-hidden />
                  </ButtonLink>
                </div>
              }
            />
          </Card>
        </div>
      )}
    </Swap>
  );
}
