import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { outcomeLabel } from '@components/reports/report-chart';
import type { AdminOperations } from '@components/reports/reports-api';
import { CardFooter, Pagination, SectionCard, Skeleton, Swap } from '@components/ui';
import { usePagedItems } from '@hooks/usePageParam';
import { formatMonth } from '@lib/date';
import { formatList } from '@lib/intl';
import { formatCount, formatLeadTime, formatPercent, formatScore } from '@lib/number';
import { Stars } from '@features/visit-ratings';
import { ReportTable, type ColumnAlign, type ReportRow } from './ReportTable';
import { TabbedCard } from './ReportTables';
import { DEFAULT_PAGE_SIZE } from '@lib/api/page';

const COMMENTS_PAGE_SIZE = 5;

type OperationRow = AdminOperations['doctors'][number];

const share = (value: number | null) => (value === null ? '—' : formatPercent(value));

const average = (value: number | null) => (value === null ? '—' : formatScore(value));

interface PagedProps<T> {
  title: string;
  items: readonly T[];
  param: string;
  empty: string;
  pageSize?: number;
  children: (shown: readonly T[], page: number) => ReactNode;
}

function Paged<T>({ title, items, param, empty, pageSize = DEFAULT_PAGE_SIZE, children }: PagedProps<T>) {
  const { t } = useTranslation('reports');
  const { page, setPage, lastPage, shown } = usePagedItems(items, param, pageSize);
  if (items.length === 0) return <p className="text-text-secondary text-sm">{empty}</p>;
  return (
    <>
      {children(shown ?? [], page)}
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

interface PagedTableProps {
  title: string;
  rowHeader: string;
  columns: readonly string[];
  rows: readonly ReportRow[];
  param: string;
  empty: string;
  align?: readonly ColumnAlign[];
}

function PagedTable({ rowHeader, columns, rows, align, ...paging }: PagedTableProps) {
  return (
    <Paged items={rows} {...paging}>
      {(shown) => (
        <ReportTable
          label={paging.title}
          rowHeader={rowHeader}
          columns={columns}
          rows={shown}
          align={align}
        />
      )}
    </Paged>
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
    t('operations.awaitingRecord'),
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
        formatCount(row.awaitingRecord),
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
          formatList(row.topTags.map(({ tag }) => t(`ratings:tags.${tag}`))) || '—',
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
      <Paged
        title={title}
        items={operations.comments}
        param="pagina-comentarios"
        empty={t('operations.noComments')}
        pageSize={COMMENTS_PAGE_SIZE}
      >
        {(shown, page) => (
          <Swap state={String(page)} sequential>
            <ul
              data-cascade
              aria-label={title}
              className="divide-border flex flex-col divide-y px-4 sm:px-5 lg:px-6"
            >
              {shown.map((comment, index) => (
                <li
                  key={`comment-${index}-${comment.visitedIn}-${comment.score}`}
                  className="flex flex-col gap-1.5 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <Stars score={comment.score} />
                    <span className="text-text-muted text-xs">
                      {formatMonth(`${comment.visitedIn}-15T12:00:00Z`)}
                    </span>
                  </div>
                  <p className="text-text text-sm leading-relaxed">{comment.comment}</p>
                  <p className="text-text-secondary text-xs">
                    {[comment.doctor ?? t('operations.exam'), comment.unit].join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          </Swap>
        )}
      </Paged>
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
