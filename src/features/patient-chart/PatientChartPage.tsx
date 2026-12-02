import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LuLock } from 'react-icons/lu';
import { useLocation, useNavigate, useParams } from 'react-router';
import { PageHeader } from '@components/layout/PageHeader';
import { ButtonLink, Card, EmptyState, QueryError, stagger, Swap, TabPanel, Tabs } from '@components/ui';
import { useCanonicalPathname } from '@hooks/useCanonicalPathname';
import { doctorAgendaUrl } from '@constants/doctor-agenda';
import {
  EXAMS_TAB,
  patientChartUrl,
  VISITS_TAB,
  type ChartSegment,
  type ResultsLinkState,
} from '@constants/patient-results';
import { queryKeys } from '@lib/query-keys';
import { AllergyBanner } from './AllergyBanner';
import { AllergyManager } from './AllergyManager';
import { fetchPatientSummary, isDenied } from './chart-api';
import { fetchClinicalSummary } from './clinical-api';
import { ClinicalSummaryTab } from './ClinicalSummaryTab';
import { MetricTrends } from './MetricTrends';
import { PatientHeader } from './PatientHeader';
import { PatientEncounters } from './PatientEncounters';
import { PatientExams } from './PatientExams';

const TABS_ID = 'patient-chart';

type ChartTab = 'summary' | 'timeline' | 'exams';

const SEGMENTS: Record<ChartTab, ChartSegment | undefined> = {
  summary: undefined,
  timeline: VISITS_TAB,
  exams: EXAMS_TAB,
};

const tabOf = (pathname: string): ChartTab =>
  pathname.endsWith(`/${EXAMS_TAB}`) ? 'exams' : pathname.endsWith(`/${VISITS_TAB}`) ? 'timeline' : 'summary';

function linkText(state: unknown, key: keyof ResultsLinkState) {
  const value = (state as Partial<ResultsLinkState> | null)?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

export function PatientChartPage() {
  const { t } = useTranslation('patientChart');
  const { id = '' } = useParams();
  const { state } = useLocation() as { state: unknown };
  const navigate = useNavigate();
  const tab = tabOf(useCanonicalPathname());
  const summary = useQuery({
    queryKey: queryKeys.doctor.patientSummary(id),
    queryFn: ({ signal }) => fetchPatientSummary(id, signal),
  });
  const clinical = useQuery({
    queryKey: queryKeys.doctor.clinicalSummary(id),
    queryFn: ({ signal }) => fetchClinicalSummary(id, signal),
    enabled: !isDenied(summary.error),
  });
  const denied = isDenied(summary.error);
  const name = summary.data?.patient.fullName ?? linkText(state, 'patientName');
  const view = denied ? 'denied' : summary.isError && !summary.data ? 'error' : 'chart';

  return (
    <>
      <PageHeader
        title={name ?? t('page.title')}
        back
        backFallback={doctorAgendaUrl()}
        morph={linkText(state, 'morph')}
      />
      <Swap state={view}>
        {denied ? (
          <Card>
            <EmptyState
              icon={<LuLock />}
              title={t('denied.title')}
              description={t('denied.text')}
              action={
                <ButtonLink to={doctorAgendaUrl()} variant="secondary">
                  {t('page.back')}
                </ButtonLink>
              }
            />
          </Card>
        ) : view === 'error' ? (
          <Card>
            <QueryError error={summary.error} onRetry={() => void summary.refetch()} />
          </Card>
        ) : (
          <div className="flex flex-col gap-4 lg:gap-5">
            <div className={stagger(0)}>
              <PatientHeader summary={summary.data} name={name ?? t('page.title')} />
            </div>
            <div className={stagger(1)}>
              <AllergyBanner
                summary={clinical.data}
                failed={clinical.isError}
                onRetry={() => void clinical.refetch()}
                action={
                  clinical.data && <AllergyManager patientId={id} allergies={clinical.data.allergies} />
                }
              />
            </div>
            <MetricTrends summary={summary.data} />
            <div className={stagger(3)}>
              <Tabs<ChartTab>
                id={TABS_ID}
                label={t('tabs.label')}
                variant="line"
                items={[
                  { value: 'summary', label: t('tabs.summary') },
                  { value: 'timeline', label: t('tabs.timeline') },
                  { value: 'exams', label: t('tabs.exams') },
                ]}
                value={tab}
                onValueChange={(next) =>
                  void navigate(patientChartUrl(id, SEGMENTS[next]), {
                    replace: true,
                    state,
                  })
                }
              />
              <TabPanel tabsId={TABS_ID} value={tab} className="mt-4 focus:outline-none">
                {tab === 'summary' ? (
                  <ClinicalSummaryTab patientId={id} summary={clinical} />
                ) : tab === 'timeline' ? (
                  <PatientEncounters patientId={id} />
                ) : (
                  <PatientExams patientId={id} />
                )}
              </TabPanel>
            </div>
          </div>
        )}
      </Swap>
    </>
  );
}
