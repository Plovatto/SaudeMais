import { useTranslation } from 'react-i18next';
import { outcomeLabel } from '@components/reports/report-chart';
import type { AdminOperations } from '@components/reports/reports-api';
import { CardFooter, Pagination, SectionCard, Skeleton, Swap } from '@components/ui';
import { usePagedItems } from '@hooks/usePageParam';
import { formatMonth } from '@lib/date';
import { formatAverage, formatCount, formatLeadTime, formatPercent } from '@lib/number';
import { Stars } from '@features/visit-ratings';
import { ReportTable, type ColumnAlign, type ReportRow } from './ReportTable';
import { TabbedCard } from './ReportTables';

const PAGE_SIZE = 10;

type OperationRow = AdminOperations['doctors'][number];

const share = (value: number | null) => (value === null ? '—' : formatPercent(value));

const average = (value: number | null) => (value === null ? '—' : formatAverage(value));

interface PagedTableProps {
  title: string;
  rowHeader: string;
  columns: readonly string[];
  rows: readonly ReportRow[];
  param: string;
  empty: string;
  align?: readonly ColumnAlign[];
}

function PagedTable({ title, rowHeader, columns, rows, param, empty, align }: PagedTableProps) {
  const { t } = useTranslation('reports');
  const { page, setPage, lastPage, shown } = usePagedItems(rows, param, PAGE_SIZE);
  if (rows.length === 0) return <p className="text-text-secondary text-sm">{empty}</p>;
  return (
    <>
      <ReportTable label={title} rowHeader={rowHeader} columns={columns} rows={shown ?? []} align={align} />
      <CardFooter>
        <Pagination
          label={t('series.pages', { title: title.toLowerCase() })}
          page={page}
          totalPages={lastPage}
          onPageChange={(next) => setPage(next)}
        />
      </CardFooter>
    </>
  );
}

function OccupancyCard({ operations }: { operations: AdminOperations }) {
  const { t } = useTranslation('reports');
  const title = t('operations.occupancyTitle');
  const columns = [
    t('operations.offered'),
    t('operations.booked'),
    t('operations.occupancy'),
    outcomeLabel('noShow'),
    t('operations.noShowRate'),
    t('operations.lateCancellations'),
  ];
  const rowsOf = (items: OperationRow[]) =>
    items.map((row) => ({
      key: row.id,
      header: row.name,
      cells: [
        formatCount(row.offered),
        formatCount(row.booked),
        share(row.occupancy),
        formatCount(row.noShow),
        share(row.noShowRate),
        formatCount(row.lateCancellations),
      ],
    }));
  return (
    <TabbedCard
      id="report-occupancy"
      title={title}
      description={t('operations.occupancyDescription')}
      tabs={[
        {
          value: 'medicos',
          label: t('operations.doctors'),
          content: (
            <PagedTable
              title={`${title}: ${t('operations.doctors')}`}
              rowHeader={t('insights.doctor')}
              columns={columns}
              rows={rowsOf(operations.doctors)}
              param="pagina-ocupacao-medicos"
              empty={t('empty.appointments')}
            />
          ),
        },
        {
          value: 'unidades',
          label: t('operations.units'),
          content: (
            <PagedTable
              title={`${title}: ${t('operations.units')}`}
              rowHeader={t('insights.unit')}
              columns={columns}
              rows={rowsOf(operations.units)}
              param="pagina-ocupacao-unidades"
              empty={t('empty.bookings')}
            />
          ),
        },
      ]}
    />
  );
}

function SatisfactionCard({ operations }: { operations: AdminOperations }) {
  const { t } = useTranslation(['reports', 'ratings']);
  const title = t('operations.satisfactionTitle');
  const columns = [
    t('operations.ratings'),
    t('operations.average'),
    ...[5, 4, 3, 2, 1].map((stars) => t('operations.stars', { count: stars })),
    t('operations.topTags'),
  ];
  const align: ColumnAlign[] = [...columns.slice(1).map((): ColumnAlign => 'end'), 'start'];
  const rowsOf = (items: OperationRow[]) =>
    items
      .filter((row) => row.ratings > 0)
      .map((row) => ({
        key: row.id,
        header: row.name,
        cells: [
          formatCount(row.ratings),
          average(row.average),
          ...[...row.distribution].reverse().map(formatCount),
          row.topTags.map(({ tag }) => t(`ratings:tags.${tag}`)).join(', ') || '—',
        ],
      }));
  const tab = (value: string, label: string, rowHeader: string, items: OperationRow[]) => ({
    value,
    label,
    content: (
      <PagedTable
        title={`${title}: ${label}`}
        rowHeader={rowHeader}
        columns={columns}
        rows={rowsOf(items)}
        param={`pagina-satisfacao-${value}`}
        empty={t('operations.noRatings')}
        align={align}
      />
    ),
  });
  return (
    <TabbedCard
      id="report-satisfaction"
      title={title}
      description={t('operations.satisfactionDescription')}
      tabs={[
        tab('medicos', t('operations.doctors'), t('insights.doctor'), operations.doctors),
        tab('unidades', t('operations.units'), t('insights.unit'), operations.units),
      ]}
    />
  );
}

function LeadTimeCard({ operations }: { operations: AdminOperations }) {
  const { t } = useTranslation('reports');
  const title = t('operations.leadTimeTitle');
  return (
    <SectionCard flush title={title}>
      <ReportTable
        label={title}
        rowHeader={t('operations.kind')}
        columns={[t('words.bookings'), t('operations.averageLead')]}
        rows={operations.leadTime.map(({ kind, bookings, averageHours }) => ({
          key: kind,
          header: t(kind === 'exam' ? 'kinds.exams' : 'kinds.appointments'),
          cells: [formatCount(bookings), averageHours === null ? '—' : formatLeadTime(averageHours)],
        }))}
      />
    </SectionCard>
  );
}

function CommentsCard({ operations }: { operations: AdminOperations }) {
  const { t } = useTranslation('reports');
  const title = t('operations.commentsTitle');
  return (
    <SectionCard
      flush={operations.comments.length > 0}
      title={title}
      description={t('operations.commentsDescription')}
    >
      <PagedTable
        title={title}
        rowHeader={t('operations.visitMonth')}
        columns={[t('insights.doctor'), t('insights.unit'), t('operations.score'), t('operations.comment')]}
        align={['start', 'start', 'end', 'start']}
        rows={operations.comments.map((comment, index) => ({
          key: `comment-${index}-${comment.visitedIn}`,
          header: formatMonth(`${comment.visitedIn}-15T12:00:00Z`),
          cells: [
            comment.doctor ?? '—',
            comment.unit,
            <Stars key="score" score={comment.score} />,
            comment.comment,
          ],
        }))}
        param="pagina-comentarios"
        empty={t('operations.noComments')}
      />
    </SectionCard>
  );
}

export function OperationsTables({ operations }: { operations: AdminOperations | undefined }) {
  return (
    <Swap state={operations ? 'ready' : 'loading'}>
      {operations ? (
        <div className="flex flex-col gap-4 lg:gap-5">
          <OccupancyCard operations={operations} />
          <SatisfactionCard operations={operations} />
          <LeadTimeCard operations={operations} />
          <CommentsCard operations={operations} />
        </div>
      ) : (
        <Skeleton className="h-72" />
      )}
    </Swap>
  );
}
