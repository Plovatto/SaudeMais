import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ClinicalListCard } from '@components/clinical-lists/ClinicalListCard';
import { ProblemRow } from '@components/clinical-lists/ClinicalRows';
import { AllergiesCard, MedicationsCard } from '@components/clinical-lists/ReportedListCards';
import { PageHeader } from '@components/layout/PageHeader';
import { Card, ListSkeleton, QueryError, stagger, Swap } from '@components/ui';
import { queryKeys } from '@lib/query-keys';
import { fetchMyHealth, myHealthApi } from './my-health-api';

const INVALIDATE = [queryKeys.patient.health];

export function MyHealthPage() {
  const { t } = useTranslation('clinicalLists');
  const query = useQuery({
    queryKey: queryKeys.patient.health,
    queryFn: ({ signal }) => fetchMyHealth(signal),
  });
  const { data } = query;
  return (
    <>
      <PageHeader title={t('myHealth.title')} subtitle={t('myHealth.subtitle')} />
      <Swap state={data ? 'ready' : query.isError ? 'error' : 'loading'}>
        {data ? (
          <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
            <AllergiesCard
              className={stagger(0)}
              audience="patient"
              items={data.allergies.items}
              state={data.allergies.state}
              api={myHealthApi}
              invalidate={INVALIDATE}
            />
            <MedicationsCard
              className={stagger(1)}
              audience="patient"
              items={data.medications}
              api={myHealthApi}
              invalidate={INVALIDATE}
            />
            <ClinicalListCard
              className={`${stagger(2)} lg:col-span-2`}
              title={t('myHealth.problems')}
              description={t('myHealth.problemsHint')}
              items={data.problems}
              keyOf={(entry) => entry.id}
              renderItem={(entry) => <ProblemRow entry={entry} />}
              empty={t('myHealth.noProblems')}
              pagesLabel={t('problems.pages')}
            />
          </div>
        ) : query.isError ? (
          <Card>
            <QueryError error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-5" aria-hidden>
            {[0, 1].map((index) => (
              <Card key={index} variant="plain" className="py-2">
                <ListSkeleton />
              </Card>
            ))}
          </div>
        )}
      </Swap>
    </>
  );
}
