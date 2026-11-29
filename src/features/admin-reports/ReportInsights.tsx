import { useTranslation } from 'react-i18next';
import { outcomeLabel } from '@components/reports/report-chart';
import type { AdminInsights } from '@components/reports/reports-api';
import { SectionCard, Skeleton, Swap } from '@components/ui';
import { formatCount } from '@lib/number';
import { ReportTable } from './ReportTable';

const outcomeColumns = () => [outcomeLabel('completed'), outcomeLabel('noShow'), outcomeLabel('cancelled')];

const counts = (values: readonly number[]) => values.map(formatCount);

interface ListCardProps {
  title: string;
  empty: string;
  rowHeader: string;
  columns: readonly string[];
  rows: readonly { id: string; name: string; values: readonly number[] }[];
}

function ListCard({ title, empty, rowHeader, columns, rows }: ListCardProps) {
  return (
    <SectionCard flush={rows.length > 0} title={title}>
      {rows.length === 0 ? (
        <p className="text-text-secondary text-sm">{empty}</p>
      ) : (
        <ReportTable
          label={title}
          rowHeader={rowHeader}
          columns={columns}
          rows={rows.map(({ id, name, values }) => ({ key: id, header: name, cells: counts(values) }))}
        />
      )}
    </SectionCard>
  );
}

export function InsightTables({ insights }: { insights: AdminInsights | undefined }) {
  return (
    <Swap state={insights ? 'ready' : 'loading'}>
      {insights ? <InsightLists insights={insights} /> : <Skeleton className="h-72" />}
    </Swap>
  );
}

function InsightLists({ insights }: { insights: AdminInsights }) {
  const { t } = useTranslation(['reports', 'common']);
  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <ListCard
        title={t('insights.doctorsTitle')}
        empty={t('empty.appointments')}
        rowHeader={t('insights.doctor')}
        columns={[t('words.bookings'), ...outcomeColumns()]}
        rows={insights.doctors.map(({ id, name, total, completed, noShow, cancelled }) => ({
          id,
          name,
          values: [total, completed, noShow, cancelled],
        }))}
      />
      <ListCard
        title={t('insights.unitsTitle')}
        empty={t('empty.bookings')}
        rowHeader={t('insights.unit')}
        columns={[t('common:chart.total'), t('kinds.appointments'), t('kinds.exams'), ...outcomeColumns()]}
        rows={insights.units.map(
          ({ id, name, total, appointments, exams, completed, noShow, cancelled }) => ({
            id,
            name,
            values: [total, appointments, exams, completed, noShow, cancelled],
          }),
        )}
      />
    </div>
  );
}
