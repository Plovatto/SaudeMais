import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuDownload, LuFileText } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import { NoBookings } from '@components/reports/NoBookings';
import { PANEL, PANEL_GRID, panelSpan } from '@components/reports/panel-grid';
import { PeriodControls } from '@components/reports/PeriodControls';
import { REPORT_PERIODS } from '@components/reports/report-periods';
import {
  downloadAdminReport,
  fetchAdminInsights,
  fetchAdminOperations,
  fetchAdminReport,
  type AdminReport,
  type ReportFormat,
} from '@components/reports/reports-api';
import { usePeriod } from '@components/reports/usePeriod';
import { Button, Card, QueryError, Reveal, Skeleton, stagger, Swap, useToast } from '@components/ui';
import { useLeaveSignal } from '@hooks/useLeaveSignal';
import { ApiError } from '@lib/api/api-error';
import { cx } from '@lib/cx';
import { errorMessage } from '@lib/messages/errors';
import { queryKeys } from '@lib/query-keys';
import { saveFile } from '@lib/save-file';
import { OperationsTables } from './OperationsTables';
import { ReportsAssistant, ReportsAssistantLayout, ReportsAssistantToggle } from './ReportsAssistant';
import { InsightTables } from './ReportInsights';
import { ReportSummary } from './ReportSummary';
import { ReportTables, SeriesCard } from './ReportTables';
import { useReportsAssistant } from './useReportsAssistant';

const NO_ERRORS = {};

const EXPORTS = [
  { format: 'xlsx', label: 'excel', icon: <LuDownload />, primary: false },
  { format: 'pdf', label: 'pdf', icon: <LuFileText />, primary: true },
] as const satisfies readonly {
  format: ReportFormat;
  label: 'excel' | 'pdf';
  icon: ReactNode;
  primary: boolean;
}[];

function ReportSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4 lg:gap-5">
      <div className={PANEL_GRID}>
        <Skeleton className={cx('h-40', panelSpan.full)} />
        <Skeleton className={cx('h-96', panelSpan.full)} />
      </div>
    </div>
  );
}

export function AdminReportsPage() {
  const { t } = useTranslation('reports');
  const { period, setPeriod } = usePeriod(REPORT_PERIODS);
  const assistant = useReportsAssistant();
  const assistantToggleRef = useRef<HTMLButtonElement>(null);
  const { show } = useToast();
  const leaving = useLeaveSignal();
  const query = useQuery({
    queryKey: queryKeys.adminReport(period),
    queryFn: ({ signal }) => fetchAdminReport(period, signal),
    placeholderData: keepPreviousData,
  });
  const insights = useQuery({
    queryKey: queryKeys.adminInsights(period),
    queryFn: ({ signal }) => fetchAdminInsights(period, signal),
    placeholderData: keepPreviousData,
    enabled: query.isSuccess,
  });
  const operations = useQuery({
    queryKey: queryKeys.adminOperations(period),
    queryFn: ({ signal }) => fetchAdminOperations(period, signal),
    placeholderData: keepPreviousData,
    enabled: query.isSuccess,
  });
  const { data, error } = query;
  const fieldErrors =
    error instanceof ApiError && (error.fields['from'] || error.fields['to']) ? error.fields : undefined;
  const empty = data && data.appointments.total + data.exams.total === 0;
  const reportState = query.isPending
    ? 'loading'
    : query.isError && !fieldErrors
      ? 'error'
      : data
        ? empty
          ? 'empty'
          : 'ready'
        : 'none';
  const ready = data !== undefined && !query.isPlaceholderData && !query.isError;
  const exporting = useMutation({
    mutationFn: ({ format, report }: { format: ReportFormat; report: AdminReport }) =>
      downloadAdminReport(report.period, format, leaving.current.signal),
    onSuccess: (file, { format, report }) => {
      saveFile(file, `${t('page.fileName', { from: report.period.from, to: report.period.to })}.${format}`);
      show({
        tone: 'success',
        message: t('page.downloaded', {
          format: t(`page.${EXPORTS.find((item) => item.format === format)?.label ?? 'excel'}`),
        }),
      });
    },
    onError: (exportError) => {
      if (!leaving.current.signal.aborted) show({ tone: 'danger', message: errorMessage(exportError) });
    },
  });

  return (
    <ReportsAssistantLayout
      control={assistant}
      aside={
        <ReportsAssistant
          control={assistant}
          period={period}
          onApplyPeriod={setPeriod}
          toggleRef={assistantToggleRef}
        />
      }
    >
      <PageHeader
        title={t('page.title')}
        subtitle={t('page.subtitle')}
        action={[
          <ReportsAssistantToggle key="assistant" control={assistant} buttonRef={assistantToggleRef} />,
          ...EXPORTS.map(({ format, label: labelKey, icon, primary }) => {
            const label = t(`page.${labelKey}`);
            const busy = exporting.isPending && exporting.variables.format === format;
            return (
              <Button
                key={format}
                variant={primary ? 'primary' : 'secondary'}
                icon={icon}
                loading={busy}
                disabled={!ready || (exporting.isPending && !busy)}
                loadingLabel={label}
                onClick={() => data && exporting.mutate({ format, report: data })}
              >
                {busy ? t('page.generating') : label}
              </Button>
            );
          }),
        ]}
      />
      <div className={cx(PANEL, 'flex flex-col gap-4 lg:gap-5')}>
        <PeriodControls config={REPORT_PERIODS} errors={fieldErrors ?? NO_ERRORS} />
        <Swap state={reportState}>
          {query.isPending && <ReportSkeleton />}
          {query.isError && !fieldErrors && (
            <Card>
              <QueryError error={error} onRetry={() => void query.refetch()} />
            </Card>
          )}
          {data && (
            <div
              aria-busy={query.isPlaceholderData}
              className={cx(
                'flex flex-col gap-4 transition-opacity duration-(--duration-base) lg:gap-5',
                query.isPlaceholderData && 'opacity-60',
              )}
            >
              {empty ? (
                <NoBookings />
              ) : (
                <>
                  <div className={PANEL_GRID}>
                    <ReportSummary
                      report={data}
                      insights={insights.data}
                      insightsError={
                        insights.isError ? (
                          <QueryError error={insights.error} onRetry={() => void insights.refetch()} />
                        ) : undefined
                      }
                      className={cx(panelSpan.full, stagger(0))}
                    />
                    <SeriesCard report={data} className={cx(panelSpan.full, stagger(1))} />
                    <ReportTables report={data} />
                  </div>
                  <Reveal value={!insights.isError || null} className="[--reveal-gap:--spacing(4)]">
                    {() => <InsightTables insights={insights.data} />}
                  </Reveal>
                  <Swap state={operations.isError ? 'error' : 'ready'}>
                    {operations.isError ? (
                      <Card>
                        <QueryError error={operations.error} onRetry={() => void operations.refetch()} />
                      </Card>
                    ) : (
                      <OperationsTables operations={operations.data} />
                    )}
                  </Swap>
                </>
              )}
            </div>
          )}
        </Swap>
      </div>
    </ReportsAssistantLayout>
  );
}
