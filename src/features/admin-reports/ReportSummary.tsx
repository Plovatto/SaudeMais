import type { ReactNode } from 'react';
import { LuCalendarClock, LuUserPlus } from 'react-icons/lu';
import { outcomeSeries } from '@components/reports/report-chart';
import { attendanceRate, reportOutcomes } from '@components/reports/report-outcomes';
import type { AdminInsights, AdminReport } from '@components/reports/reports-api';
import { AnimatedNumber, CardFooter, SectionCard, Skeleton, Swap } from '@components/ui';
import { cx } from '@lib/cx';
import { formatPercent } from '@lib/number';
import { plural } from '@lib/plural';

const GROUPS = outcomeSeries(['completed', 'open', 'cancelled', 'noShow']);

const STRIP =
  'grid grid-cols-2 gap-px bg-border @min-[40rem]/panel:grid-cols-5 [&>*]:bg-surface [&>*:first-child]:col-span-2 @min-[40rem]/panel:[&>*:first-child]:col-span-1';

const share = (value: number, total: number) => (total === 0 ? 0 : value / total);

function Metric({
  label,
  marker,
  value,
  foot,
}: {
  label: string;
  marker?: ReactNode;
  value: number;
  foot: ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5 px-4 py-4 lg:px-5">
      <span className="text-text-secondary flex items-center gap-2 text-[0.8125rem]">
        {marker}
        {label}
      </span>
      <span className="text-text text-[1.625rem]/none font-semibold tracking-[-0.02em] tabular-nums">
        <AnimatedNumber value={value} />
      </span>
      <span className="text-text-muted text-xs tabular-nums">{foot}</span>
    </div>
  );
}

function Extra({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <li role="group" aria-label={label} className="flex items-center gap-2 text-[0.8125rem]">
      <span aria-hidden className="text-text-muted [&_svg]:size-4">
        {icon}
      </span>
      <span className="text-text-secondary">{label}</span>
      <span className="text-text font-semibold tabular-nums">
        <AnimatedNumber value={value} />
      </span>
      <span className="text-text-muted">{hint}</span>
    </li>
  );
}

function Extras({ insights }: { insights: AdminInsights | undefined }) {
  return (
    <Swap state={insights ? 'ready' : 'loading'}>
      {insights ? (
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Extra
            icon={<LuUserPlus />}
            label="Novas contas"
            value={insights.signups.total}
            hint="cadastradas no período"
          />
          <Extra
            icon={<LuCalendarClock />}
            label="Reagendamentos"
            value={insights.reschedules.total}
            hint={`em ${plural(insights.reschedules.bookings, 'agendamento', 'agendamentos')}`}
          />
        </ul>
      ) : (
        <Skeleton aria-busy="true" className="h-5 w-72 max-w-full" />
      )}
    </Swap>
  );
}

export interface ReportSummaryProps {
  report: AdminReport;
  insights: AdminInsights | undefined;
  insightsError?: ReactNode;
  className?: string;
}

export function ReportSummary({ report, insights, insightsError, className }: ReportSummaryProps) {
  const outcomes = reportOutcomes(report);
  const attendance = attendanceRate(outcomes);
  return (
    <SectionCard flush title="Resumo do período" className={className}>
      <div className={STRIP}>
        <Metric
          label="Agendamentos"
          value={outcomes.total}
          foot={
            <span role="group" aria-label="Comparecimento" className="text-success-text font-semibold">
              {attendance === null ? '—' : formatPercent(attendance)} de comparecimento
            </span>
          }
        />
        <ul aria-label="Situação dos agendamentos" className="contents">
          {GROUPS.map(({ key, label, swatch }) => (
            <li key={key} className="bg-surface">
              <Metric
                label={label}
                marker={<span aria-hidden className={cx(swatch, 'size-2 rounded-full')} />}
                value={outcomes[key]}
                foot={`${formatPercent(share(outcomes[key], outcomes.total))} do total`}
              />
            </li>
          ))}
        </ul>
      </div>
      <CardFooter>
        <div className="me-auto py-1">{insightsError ?? <Extras insights={insights} />}</div>
      </CardFooter>
    </SectionCard>
  );
}
