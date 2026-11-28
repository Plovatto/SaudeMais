import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { LuFileX, LuLock } from 'react-icons/lu';
import { useLocation, useParams } from 'react-router';
import { ExpandableCard } from '@components/bookings/ExpandableCard';
import { ExamResultView } from '@components/exam-results/ExamResultView';
import { PagedResults } from '@components/bookings/PagedResults';
import { PageHeader } from '@components/layout/PageHeader';
import { AnimatedList, ButtonLink, Card, EmptyState, Swap } from '@components/ui';
import { doctorAgendaUrl } from '@constants/doctor-agenda';
import type { ResultsLinkState } from '@constants/patient-results';
import { useClampedPage, usePageParam } from '@hooks/usePageParam';
import { ApiError } from '@lib/api/api-error';
import { formatDateTime } from '@lib/date';
import { NO_LINK_MESSAGE } from '@lib/messages/errors.pt-BR';
import { queryKeys } from '@lib/query-keys';
import { listPatientResults } from './results-api';
import { plural } from '@lib/plural';

const DENIED = new Set(['FORBIDDEN_NO_LINK', 'VALIDATION_ERROR']);

const found = (total: number) => plural(total, 'resultado', 'resultados');

const isDenied = (error: unknown) => error instanceof ApiError && DENIED.has(error.code);

function linkText(state: unknown, key: keyof ResultsLinkState) {
  const value = (state as Partial<ResultsLinkState> | null)?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

export function PatientResultsPage() {
  const { id = '' } = useParams();
  const state: unknown = useLocation().state;
  const name = linkText(state, 'patientName');
  const [page, setPage] = usePageParam();
  const query = useQuery({
    queryKey: queryKeys.doctor.patientResults(id, page),
    queryFn: ({ signal }) => listPatientResults(id, page, signal),
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2] === id ? previous : undefined),
  });
  const { lastPage, outOfRange } = useClampedPage(page, setPage, query.data);
  const results = useRef<HTMLParagraphElement>(null);

  return (
    <>
      <PageHeader
        title={name ? `Exames de ${name}` : 'Exames do paciente'}
        back
        backFallback={doctorAgendaUrl()}
        morph={linkText(state, 'morph')}
      />
      <Swap state={isDenied(query.error) ? 'denied' : 'list'}>
        {isDenied(query.error) ? (
          <Card>
            <EmptyState
              icon={<LuLock />}
              title="Sem acesso aos exames deste paciente"
              description={NO_LINK_MESSAGE}
              action={
                <ButtonLink to={doctorAgendaUrl()} variant="secondary">
                  Voltar para a agenda
                </ButtonLink>
              }
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            <PagedResults
              list={{ query, items: outOfRange ? undefined : query.data?.items, page, lastPage, setPage }}
              found={found}
              resultsRef={results}
              empty={
                <EmptyState
                  icon={<LuFileX />}
                  title="Nenhum resultado de exame"
                  description="Os resultados deste paciente aparecem aqui quando o laboratório os enviar."
                />
              }
            >
              {(items) => (
                <AnimatedList
                  className="flex flex-col gap-3"
                  items={items}
                  getKey={(result) => result.booking.id}
                  renderItem={(result) => {
                    const { booking } = result;
                    return (
                      <ExpandableCard
                        headline={
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="text-text font-semibold">{booking.examType.name}</span>
                            <time dateTime={booking.startsAt} className="text-text-secondary text-sm">
                              {formatDateTime(booking.startsAt)}
                            </time>
                          </span>
                        }
                      >
                        <ExamResultView result={result} headingLevel={3} />
                      </ExpandableCard>
                    );
                  }}
                />
              )}
            </PagedResults>
          </div>
        )}
      </Swap>
    </>
  );
}
