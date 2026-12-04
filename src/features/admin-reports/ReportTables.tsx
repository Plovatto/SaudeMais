import { useTranslation } from 'react-i18next';
import { statusDisplay, type StatusKey } from '@components/bookings/booking-display';
import { FormTabs, type FormTab } from '@components/forms/FormTabs';
import { panelSpan } from '@components/reports/panel-grid';
import { outcomeLabel } from '@components/reports/report-chart';
import { seriesCopy, TOP_LISTS, topListCopy } from '@components/reports/report-copy';
import { outcomesOf } from '@components/reports/report-outcomes';
import type { AdminReport } from '@components/reports/reports-api';
import { CardFooter, Pagination, SectionCard, StatusChip } from '@components/ui';
import { usePagedItems } from '@hooks/usePageParam';
import { formatDate } from '@lib/date';
import { formatCount } from '@lib/number';
import { ReportTable } from './ReportTable';
import { DEFAULT_PAGE_SIZE } from '@lib/api/page';

type Kind = AdminReport['appointments'];

type StatusField =
  'pending' | 'confirmed' | 'awaitingRecord' | 'completed' | 'noShow' | 'cancelled' | 'expired';

const STATUSES: readonly { field: StatusField; status: StatusKey; exams: boolean }[] = [
  { field: 'pending', status: 'pending', exams: false },
  { field: 'confirmed', status: 'confirmed', exams: true },
  { field: 'awaitingRecord', status: 'awaiting', exams: true },
  { field: 'completed', status: 'completed', exams: true },
  { field: 'noShow', status: 'no_show', exams: false },
  { field: 'cancelled', status: 'cancelled', exams: true },
  { field: 'expired', status: 'expired', exams: false },
];

const CANCELLED_BY = [
  'patient',
  'doctor',
  'admin',
  'system',
] as const satisfies readonly (keyof Kind['cancelledBy'])[];

const SERIES_PAGE_PARAM = 'pagina-serie';

const counts = (values: readonly number[]) => values.map(formatCount);

export function SeriesCard({ report, className }: { report: AdminReport; className?: string }) {
  const { t } = useTranslation(['reports', 'common']);
  const { title, rowHeader, rowLabel } = seriesCopy(report.period.granularity);
  const values = (point: Parameters<typeof outcomesOf>[0]) => {
    const { total, completed, open, cancelled, noShow } = outcomesOf(point);
    return [total, completed, open, cancelled, noShow];
  };
  const totals = report.series
    .map(values)
    .reduce((sum, row) => sum.map((value, index) => value + (row[index] ?? 0)), [0, 0, 0, 0, 0]);
  const { page, setPage, lastPage, shown } = usePagedItems(
    report.series,
    SERIES_PAGE_PARAM,
    DEFAULT_PAGE_SIZE,
  );
  return (
    <SectionCard
      title={title}
      description={t('series.description')}
      stackActions
      action={
        <span className="text-text-muted text-xs tabular-nums">
          {t('series.range', { from: formatDate(report.period.from), to: formatDate(report.period.to) })}
        </span>
      }
      flush
      className={className}
    >
      <ReportTable
        label={title}
        rowHeader={rowHeader}
        columns={[
          t('common:chart.total'),
          outcomeLabel('completed'),
          outcomeLabel('open'),
          outcomeLabel('cancelled'),
          outcomeLabel('noShow'),
        ]}
        rows={(shown ?? []).map((point) => ({
          key: point.start,
          header: rowLabel(point.start),
          cells: counts(values(point)),
        }))}
        total={counts(totals)}
      />
      <CardFooter>
        <Pagination
          label={t('series.pages', { title: title.toLowerCase() })}
          page={page}
          totalPages={lastPage}
          onPageChange={(next) => setPage(next)}
        />
      </CardFooter>
    </SectionCard>
  );
}

function StatusTable({ report }: { report: AdminReport }) {
  const { t } = useTranslation('reports');
  return (
    <ReportTable
      label={t('status.tableLabel')}
      rowHeader={t('status.rowHeader')}
      columns={[t('kinds.appointments'), t('kinds.exams')]}
      rows={STATUSES.map(({ field, status, exams }) => {
        const display = statusDisplay(status, 'admin');
        return {
          key: field,
          header: (
            <StatusChip tone={display.tone} icon={display.icon}>
              {display.label}
            </StatusChip>
          ),
          cells: [formatCount(report.appointments[field]), exams ? formatCount(report.exams[field]) : '—'],
        };
      })}
      total={counts([report.appointments.total, report.exams.total])}
    />
  );
}

function CancelledByTable({ report }: { report: AdminReport }) {
  const { t } = useTranslation('reports');
  const { appointments, exams } = report;
  return (
    <>
      <ReportTable
        label={t('status.cancelledByTitle')}
        rowHeader={t('status.cancelledByHeader')}
        columns={[t('kinds.appointments'), t('kinds.exams')]}
        rows={[
          ...CANCELLED_BY.map((key) => ({
            key,
            header: t(`status.${key}`),
            cells: counts([appointments.cancelledBy[key], exams.cancelledBy[key]]),
          })),
          {
            key: 'expired',
            header: t('status.notConfirmed'),
            cells: [formatCount(appointments.expired), '—'],
          },
        ]}
        total={counts([outcomesOf(appointments).cancelled, outcomesOf(exams).cancelled])}
      />
      <p className="text-text-muted px-3 text-[0.8125rem] lg:px-4">
        {t('status.late', {
          appointments: t('status.lateAppointments', { count: appointments.lateCancellations }),
          exams: t('status.lateExams', { count: exams.lateCancellations }),
        })}
      </p>
    </>
  );
}

interface TabbedCardProps {
  id: string;
  title: string;
  description?: string;
  tabs: readonly FormTab[];
}

export function TabbedCard({ id, title, description, tabs }: TabbedCardProps) {
  return (
    <SectionCard flush title={title} description={description} className={panelSpan.full}>
      <div className="pb-2 [&_[role=tabpanel]>p]:px-4 lg:[&_[role=tabpanel]>p]:px-5">
        <FormTabs id={id} label={title} tabs={tabs} listClassName="mx-4 lg:mx-5" />
      </div>
    </SectionCard>
  );
}

export function ReportTables({ report }: { report: AdminReport }) {
  const { t } = useTranslation('reports');
  return (
    <>
      <TabbedCard
        id="report-status"
        title={t('status.title')}
        tabs={[
          { value: 'situacao', label: t('status.tab'), content: <StatusTable report={report} /> },
          {
            value: 'cancelamentos',
            label: t('status.cancelledByTitle'),
            content: <CancelledByTable report={report} />,
          },
        ]}
      />
      <TabbedCard
        id="report-top"
        title={t('topLists.title')}
        tabs={TOP_LISTS.map((list) => {
          const { key } = list;
          const { title, tab, rowHeader, empty } = topListCopy(list);
          const items = report[key];
          return {
            value: key,
            label: tab,
            content:
              items.length === 0 ? (
                <p className="text-text-secondary text-sm">{empty}</p>
              ) : (
                <ReportTable
                  label={title}
                  rowHeader={rowHeader}
                  columns={[t('words.bookings')]}
                  rows={items.map(({ id, name, total }) => ({
                    key: id,
                    header: name,
                    cells: [formatCount(total)],
                  }))}
                />
              ),
          };
        })}
      />
    </>
  );
}
