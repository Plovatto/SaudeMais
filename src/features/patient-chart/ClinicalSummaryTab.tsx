import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCircleCheck } from 'react-icons/lu';
import { ClinicalListCard } from '@components/clinical-lists/ClinicalListCard';
import { ProblemRow } from '@components/clinical-lists/ClinicalRows';
import type { Problem } from '@components/clinical-lists/clinical-types';
import { MedicationsCard } from '@components/clinical-lists/ReportedListCards';
import { useEntryActions } from '@components/clinical-lists/useEntryActions';
import { CardAddButton, Card, ListSkeleton, QueryError, Swap } from '@components/ui';
import { useConfirmedAction } from '@hooks/useConfirmedAction';
import { useRefreshQueries } from '@hooks/useRefreshQueries';
import { queryKeys } from '@lib/query-keys';
import { queryState } from '@lib/query-state';
import type { ClinicalSummary } from '@components/clinical-lists/clinical-lookup-api';
import { clinicalApi, type ClinicalApi } from './clinical-api';
import { LastVisitCard } from './LastVisitCard';
import { PendingCard } from './PendingCard';
import { ProblemForm } from './ProblemForm';
import { problemBody, problemChanges } from './problem-schemas';

function ProblemsCard({
  problems,
  api,
  patientId,
  originAppointmentId,
  className,
}: {
  problems: ClinicalSummary['problems'];
  api: ClinicalApi;
  patientId: string;
  originAppointmentId: string | undefined;
  className?: string | undefined;
}) {
  const { t } = useTranslation('clinicalLists');
  const cardRef = useRef<HTMLElement>(null);
  const invalidate = [queryKeys.doctor.clinicalSummary(patientId)];
  const refresh = useRefreshQueries(invalidate);
  const actions = useEntryActions<Problem>({
    list: 'problems',
    cardRef,
    invalidate,
    nameOf: (entry) => entry.icd.name,
    canEdit: () => true,
    remove: api.removeProblem,
  });
  const resolution = useConfirmedAction<Problem>({
    keyOf: (entry) => entry.id,
    run: (entry) => api.updateProblem(entry.id, { clinicalStatus: 'resolved' }),
    invalidate,
    success: () => t('problems.resolved'),
    messages: {},
  });
  const items = [...problems.confirmed, ...problems.hypotheses];
  return (
    <ClinicalListCard
      ref={cardRef}
      className={className}
      title={t('problems.title')}
      description={
        items.length === 0
          ? undefined
          : t('problems.description', {
              confirmed: problems.confirmed.length,
              hypotheses: problems.hypotheses.length,
            })
      }
      action={<CardAddButton label={t('problems.add')} compact onClick={actions.editor.create} />}
      items={items}
      keyOf={(entry) => entry.id}
      renderItem={(entry) => (
        <ProblemRow
          entry={entry}
          actions={actions.actionsOf(entry, [
            {
              label: t('actions.resolve'),
              icon: <LuCircleCheck />,
              disabled: resolution.isBusy(entry),
              onSelect: () => resolution.run(entry),
            },
          ])}
        />
      )}
      empty={t('problems.empty')}
      pagesLabel={t('problems.pages')}
    >
      {actions.editor.panel(
        (entry) => t(entry ? 'problems.edit' : 'problems.add'),
        (entry, close) => (
          <ProblemForm
            entry={entry}
            onClose={close}
            onSave={async (values) => {
              await (entry
                ? api.updateProblem(entry.id, problemChanges(values))
                : api.addProblem(problemBody(values, originAppointmentId)));
              await refresh();
            }}
          />
        ),
      )}
      {actions.removal}
    </ClinicalListCard>
  );
}

const column = 'contents lg:flex lg:flex-col lg:gap-5';

function SummarySkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-5" aria-hidden>
      {[0, 1, 2, 3].map((index) => (
        <Card key={index} variant="plain" className="py-2">
          <ListSkeleton />
        </Card>
      ))}
    </div>
  );
}

export interface ClinicalSummaryTabProps {
  patientId: string;
  summary: UseQueryResult<ClinicalSummary>;
}

export function ClinicalSummaryTab({ patientId, summary }: ClinicalSummaryTabProps) {
  const api = useMemo(() => clinicalApi(patientId), [patientId]);
  const invalidate = [queryKeys.doctor.clinicalSummary(patientId)];
  const { data } = summary;
  const originAppointmentId = data?.lastVisit?.own ? data.lastVisit.appointmentId : undefined;
  return (
    <Swap state={queryState(summary, data)}>
      {data ? (
        <div data-cascade className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
          <div data-cascade className={column}>
            <ProblemsCard
              problems={data.problems}
              api={api}
              patientId={patientId}
              originAppointmentId={originAppointmentId}
            />
            <PendingCard className="max-lg:order-3" pending={data.pending} />
          </div>
          <div data-cascade className={column}>
            <MedicationsCard
              className="max-lg:order-2"
              audience="doctor"
              items={data.medications}
              api={api}
              invalidate={invalidate}
              confirm={api.confirmMedication}
            />
            <LastVisitCard className="max-lg:order-4" visit={data.lastVisit} />
          </div>
        </div>
      ) : summary.isError ? (
        <Card>
          <QueryError error={summary.error} onRetry={() => void summary.refetch()} />
        </Card>
      ) : (
        <SummarySkeleton />
      )}
    </Swap>
  );
}
