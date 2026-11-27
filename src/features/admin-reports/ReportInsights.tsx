import { LuCalendarClock, LuUserPlus } from 'react-icons/lu';
import type { AdminInsights } from '@components/reports/reports-api';
import { SectionCard, Skeleton, StatTile, stagger } from '@components/ui';
import { formatCount } from '@lib/number';
import { plural } from '@lib/plural';
import { ReportTable } from './ReportTable';

const OUTCOME_COLUMNS = ['Realizados', 'Faltas', 'Cancelados'];

const counts = (values: readonly number[]) => values.map(formatCount);

export const INSIGHT_TILE_GRID = 'grid grid-cols-2 gap-3 lg:gap-4';

export function InsightTiles({ insights }: { insights: AdminInsights | undefined }) {
  if (!insights) {
    return (
      <div className={INSIGHT_TILE_GRID}>
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
    );
  }
  const { signups, reschedules } = insights;
  return (
    <div className={INSIGHT_TILE_GRID}>
      <StatTile
        label="Novas contas"
        icon={<LuUserPlus />}
        value={signups.total}
        foot="cadastradas no período"
        trend={signups.series.map(({ total }) => total)}
        className={stagger(0)}
      />
      <StatTile
        label="Reagendamentos"
        icon={<LuCalendarClock />}
        value={reschedules.total}
        foot={`em ${plural(reschedules.bookings, 'agendamento', 'agendamentos')}`}
        className={stagger(1)}
      />
    </div>
  );
}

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
  if (!insights) return <Skeleton className="h-72" />;
  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <ListCard
        title="Médicos com mais agendamentos"
        empty="Nenhuma consulta no período."
        rowHeader="Médico"
        columns={['Agendamentos', ...OUTCOME_COLUMNS]}
        rows={insights.doctors.map(({ id, name, total, completed, noShow, cancelled }) => ({
          id,
          name,
          values: [total, completed, noShow, cancelled],
        }))}
      />
      <ListCard
        title="Agendamentos por unidade"
        empty="Nenhum agendamento no período."
        rowHeader="Unidade"
        columns={['Total', 'Consultas', 'Exames', ...OUTCOME_COLUMNS]}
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
