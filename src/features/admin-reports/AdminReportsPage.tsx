import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { LuDownload, LuFileText } from 'react-icons/lu';
import { PageHeader } from '@components/layout/PageHeader';
import { NoBookings } from '@components/reports/NoBookings';
import { PeriodControls } from '@components/reports/PeriodControls';
import { REPORT_PERIODS } from '@components/reports/report-periods';
import { attendanceRate, reportOutcomes } from '@components/reports/report-outcomes';
import {
  downloadAdminReport,
  fetchAdminInsights,
  fetchAdminReport,
  type AdminReport,
  type ReportFormat,
} from '@components/reports/reports-api';
import { usePeriod } from '@components/reports/usePeriod';
import {
  Button,
  Card,
  QueryError,
  Reveal,
  Skeleton,
  StatTile,
  stagger,
  Swap,
  useToast,
} from '@components/ui';
import { useLeaveSignal } from '@hooks/useLeaveSignal';
import { ApiError } from '@lib/api/api-error';
import { cx } from '@lib/cx';
import { errorMessage } from '@lib/messages/errors.pt-BR';
import { formatPercent } from '@lib/number';
import { queryKeys } from '@lib/query-keys';
import { saveFile } from '@lib/save-file';
import { InsightTables, InsightTiles } from './ReportInsights';
import { ReportTables } from './ReportTables';

const NO_ERRORS = {};

const EXPORTS: readonly { format: ReportFormat; label: string; icon: ReactNode; primary: boolean }[] = [
  { format: 'xlsx', label: 'Excel', icon: <LuDownload />, primary: false },
  { format: 'pdf', label: 'PDF', icon: <LuFileText />, primary: true },
];

const TILE_GRID = 'grid grid-cols-2 gap-3 min-[1281px]:grid-cols-5 sm:grid-cols-6 lg:gap-4';

const TILE_COUNT = 5;

const tileSpan = (index: number) =>
  cx(
    index < 3 ? 'sm:col-span-2' : 'sm:col-span-3',
    index === TILE_COUNT - 1 && 'max-sm:col-span-2',
    'min-[1281px]:col-span-1',
  );

function SummaryTiles({ report }: { report: AdminReport }) {
  const outcomes = reportOutcomes(report);
  const attendance = attendanceRate(outcomes);
  const tiles = [
    { label: 'Agendamentos', value: outcomes.total },
    { label: 'Realizados', value: outcomes.completed },
    { label: 'Cancelados', value: outcomes.cancelled },
    { label: 'Faltas', value: outcomes.noShow },
    { label: 'Comparecimento', value: attendance ?? '—', format: formatPercent },
  ];
  return (
    <div className={TILE_GRID}>
      {tiles.map(({ label, value, format }, index) => (
        <StatTile
          key={label}
          compact
          label={label}
          value={value}
          format={format}
          className={cx(stagger(index), tileSpan(index))}
        />
      ))}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4 lg:gap-5">
      <div className={TILE_GRID}>
        {Array.from({ length: TILE_COUNT }, (_, index) => (
          <Skeleton key={index} className={cx('h-[88px]', tileSpan(index))} />
        ))}
      </div>
      <Skeleton className="h-72" />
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
      <div className="flex flex-col gap-4 lg:gap-5">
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
                  <SummaryTiles report={data} />
                  <Swap state={insights.isError ? 'error' : 'tiles'}>
                    {insights.isError ? (
                      <Card>
                        <QueryError error={insights.error} onRetry={() => void insights.refetch()} />
                      </Card>
                    ) : (
                      <InsightTiles insights={insights.data} />
                    )}
                  </Swap>
                  <ReportTables report={data} />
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
