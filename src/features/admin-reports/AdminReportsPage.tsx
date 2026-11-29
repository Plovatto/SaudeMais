import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { LuDownload, LuFileText } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import { NoBookings } from '@components/reports/NoBookings';
import { PANEL, PANEL_GRID, panelSpan } from '@components/reports/panel-grid';
import { PeriodControls } from '@components/reports/PeriodControls';
import { REPORT_PERIODS } from '@components/reports/report-periods';
import {
  downloadAdminReport,
  fetchAdminInsights,
  fetchAdminReport,
  type AdminReport,
  type ReportFormat,
} from '@components/reports/reports-api';
import { usePeriod } from '@components/reports/usePeriod';
import { Button, Card, QueryError, Reveal, Skeleton, stagger, Swap, useToast } from '@components/ui';
import { useLeaveSignal } from '@hooks/useLeaveSignal';
import { ApiError } from '@lib/api/api-error';
import { cx } from '@lib/cx';
import { errorMessage } from '@lib/messages/errors.pt-BR';
import { queryKeys } from '@lib/query-keys';
import { saveFile } from '@lib/save-file';
import { InsightTables } from './ReportInsights';
import { ReportSummary } from './ReportSummary';
import { ReportTables, SeriesCard } from './ReportTables';

const NO_ERRORS = {};

const EXPORTS: readonly { format: ReportFormat; label: string; icon: ReactNode; primary: boolean }[] = [
  { format: 'xlsx', label: 'Excel', icon: <LuDownload />, primary: false },
  { format: 'pdf', label: 'PDF', icon: <LuFileText />, primary: true },
];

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
  const { period } = usePeriod(REPORT_PERIODS);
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
      saveFile(file, `relatorio_${report.period.from}_a_${report.period.to}.${format}`);
      show({
        tone: 'success',
        message: `Relatório em ${EXPORTS.find((item) => item.format === format)?.label ?? format} baixado.`,
      });
    },
    onError: (exportError) => {
      if (!leaving.current.signal.aborted) show({ tone: 'danger', message: errorMessage(exportError) });
    },
  });

  return (
    <>
      <PageHeader
        title="Relatórios"
        subtitle="Escolha o período, confira na tela e exporte."
        action={EXPORTS.map(({ format, label, icon, primary }) => {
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
              {busy ? 'Gerando…' : label}
            </Button>
          );
        })}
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
                </>
              )}
            </div>
          )}
        </Swap>
      </div>
    </>
  );
}
