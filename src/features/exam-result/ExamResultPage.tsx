import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LuDownload, LuFileText, LuFileX } from 'react-icons/lu';
import { useParams } from 'react-router';
import { examResultPdf } from '@components/exam-results/exam-result-pdf';
import { PreviousVersions } from '@components/exam-results/PreviousVersions';
import { ResultMeta } from '@components/exam-results/ResultMeta';
import { ResultImages } from '@components/exam-results/ResultImages';
import { ReportText } from '@components/exam-results/ResultVersion';
import { PageColumn } from '@components/layout/PageColumn';
import { PageHeader } from '@components/layout/PageHeader';
import {
  Button,
  ButtonLink,
  EmptyState,
  FormAlert,
  QueryError,
  Reveal,
  SectionCard,
  Skeleton,
  Swap,
  stagger,
  useToast,
} from '@components/ui';
import { PATIENT_PAST_PATH } from '@constants/areas';
import { useLeaveSignal } from '@hooks/useLeaveSignal';
import { ApiError } from '@lib/api/api-error';
import { apiFetch } from '@lib/api/api-fetch';
import { cx } from '@lib/cx';
import { civilDateInSaoPaulo, formatCivilDate } from '@lib/date';
import { errorMessage } from '@lib/messages/errors';
import { queryKeys } from '@lib/query-keys';
import { saveFile } from '@lib/save-file';
import { ResultItems } from './ResultItems';
import { ResultSummary } from './ResultSummary';

const GONE_CODES = new Set(['NOT_FOUND', 'VALIDATION_ERROR']);

export function ExamResultPage() {
  const { t } = useTranslation(['results', 'common']);
  const bookingId = useParams().id ?? '';
  const { show } = useToast();
  const result = useQuery({
    queryKey: queryKeys.patient.examResult(bookingId),
    queryFn: ({ signal }) =>
      apiFetch('get', '/api/patient/exam-results/{bookingId}', { params: { bookingId }, signal }),
  });
  const leaving = useLeaveSignal();
  const download = useMutation({
    mutationFn: () => examResultPdf(bookingId, leaving.current.signal),
    onSuccess: (file) =>
      saveFile(
        file,
        t('page.fileName', {
          date: result.data ? civilDateInSaoPaulo(new Date(result.data.booking.startsAt)) : bookingId,
        }),
      ),
    onError: (error) => {
      if (!leaving.current.signal.aborted) show({ tone: 'danger', message: errorMessage(error) });
    },
  });
  const missing = result.error instanceof ApiError && GONE_CODES.has(result.error.code);
  const data = result.data;

  const state = data ? 'ready' : result.isPending ? 'loading' : missing ? 'gone' : 'error';

  if (!data) {
    return (
      <PageColumn>
        <Swap state={state}>
          <PageHeader title={t('page.title')} back backFallback={PATIENT_PAST_PATH} />
          {result.isPending && (
            <div aria-busy="true" className="flex flex-col gap-4">
              <Skeleton className="rounded-card h-24" />
              <Skeleton className="rounded-card h-80" />
            </div>
          )}
          {missing && (
            <EmptyState
              icon={<LuFileX />}
              title={t('page.missingTitle')}
              description={t('page.missingText')}
              action={
                <ButtonLink to={PATIENT_PAST_PATH} variant="secondary">
                  {t('common:actions.backToBookings')}
                </ButtonLink>
              }
            />
          )}
          {result.isError && !missing && (
            <QueryError error={result.error} onRetry={() => void result.refetch()} />
          )}
        </Swap>
      </PageColumn>
    );
  }

  const { booking, current, previous } = data;
  const collected = formatCivilDate(booking.startsAt);
  const meta = <ResultMeta version={current} />;

  return (
    <PageColumn>
      <PageHeader
        title={booking.examType.name}
        subtitle={t('page.subtitle', { date: collected, unit: booking.unit.name })}
        back
        backFallback={PATIENT_PAST_PATH}
        action={
          <Button
            variant="secondary"
            icon={<LuDownload />}
            loading={download.isPending}
            loadingLabel={t('page.downloadingLabel')}
            onClick={() => download.mutate()}
          >
            {download.isPending ? t('page.downloading') : t('page.download')}
          </Button>
        }
      />
      <div className="flex flex-col gap-6">
        <Swap state={current.items ? 'items' : 'report'}>
          {current.items ? (
            <>
              <ResultSummary items={current.items} />
              <ResultItems items={current.items} meta={meta} />
              <div className={cx('-mt-3', stagger(3))}>
                <FormAlert tone="quiet" role="note" icon={<LuFileText />}>
                  {t('page.note')}
                </FormAlert>
              </div>
            </>
          ) : (
            <SectionCard title={t('report')} action={meta} className={stagger(0)}>
              <ReportText report={current.report ?? ''} />
              <ResultImages images={current.images} />
            </SectionCard>
          )}
        </Swap>
        <Reveal value={previous.length > 0 || null} className="[--reveal-gap:--spacing(6)]">
          {() => (
            <div className={stagger(4)}>
              <PreviousVersions versions={previous} headingLevel={2} />
            </div>
          )}
        </Reveal>
      </div>
    </PageColumn>
  );
}
