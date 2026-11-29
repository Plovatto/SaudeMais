import { useTranslation } from 'react-i18next';
import { LuArrowRight } from 'react-icons/lu';
import { Button, StatusChip } from '@components/ui';
import type { SoftTone } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { formatCivilDate, formatDateTime } from '@lib/date';
import type { ChartExam } from './chart-api';

const STEPS: readonly ChartExam['progress'][] = ['requested', 'scheduled', 'resulted'];

const TONES: Record<ChartExam['progress'], SoftTone> = {
  requested: 'warning',
  scheduled: 'info',
  resulted: 'success',
};

function Steps({ progress }: { progress: ChartExam['progress'] }) {
  const { t } = useTranslation('encounters');
  const current = STEPS.indexOf(progress) + 1;
  return (
    <span role="img" aria-label={t('exams.steps', { current })} className="my-1 flex w-20 gap-1">
      {STEPS.map((step, index) => (
        <span
          key={step}
          className={cx(
            'h-1.5 flex-1 rounded-full motion-safe:transition-colors motion-safe:duration-(--duration-base)',
            index < current ? 'bg-role-strong' : 'bg-surface-strong',
          )}
        />
      ))}
    </span>
  );
}

function useLines(exam: ChartExam) {
  const { t } = useTranslation('encounters');
  const { request, booking, result } = exam;
  const origin = request
    ? t(request.own ? 'exams.requestedByYou' : 'exams.requestedBy', {
        doctor: request.doctor.fullName,
        date: formatCivilDate(exam.at),
      })
    : t('exams.withoutRequest');
  const stage = result
    ? `${t('exams.resultOn', { date: formatCivilDate(result.receivedAt) })}${result.amended ? ` · ${t('exams.amended', { version: result.version })}` : ''}`
    : booking
      ? `${t(booking.status === 'completed' ? 'exams.doneOn' : 'exams.scheduledFor', { date: formatDateTime(booking.startsAt) })} · ${booking.unit.name}`
      : undefined;
  return { origin, stage };
}

export function ExamProgressRow({ exam, onSeeResults }: { exam: ChartExam; onSeeResults: () => void }) {
  const { t } = useTranslation('encounters');
  const { origin, stage } = useLines(exam);
  return (
    <article className="flex items-start gap-3 px-4 py-3.5 lg:px-5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-text text-sm font-semibold break-words">{exam.examType.name}</p>
        <Steps progress={exam.progress} />
        <p className="text-text-secondary text-sm break-words">{origin}</p>
        {stage && <p className="text-text-muted text-xs break-words">{stage}</p>}
        {exam.request?.note && <p className="text-text-muted text-xs break-words">{exam.request.note}</p>}
        {exam.progress === 'resulted' && (
          <Button variant="ghost" size="sm" onClick={onSeeResults} className="-ms-3 mt-1 self-start">
            {t('exams.seeResults')}
            <LuArrowRight aria-hidden className="size-4" />
          </Button>
        )}
      </div>
      <StatusChip tone={TONES[exam.progress]} className="shrink-0">
        {t(`exams.progress.${exam.progress}`)}
      </StatusChip>
    </article>
  );
}
