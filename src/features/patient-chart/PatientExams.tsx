import { useTranslation } from 'react-i18next';
import { LuClipboardList } from 'react-icons/lu';
import { EmptyState, Segmented, Swap } from '@components/ui';
import { EXAM_VIEW_PARAM, EXAM_VIEWS } from '@constants/patient-results';
import { resetPageAnd } from '@hooks/usePageParam';
import { useChoiceParam } from '@hooks/useSearchParam';
import { queryKeys } from '@lib/query-keys';
import { EXAM_FILTERS, fetchPatientExams, type ChartExam, type ExamFilter } from './chart-api';
import { ChartCursorList } from './ChartCursorList';
import { ExamProgressRow } from './ExamProgressRow';
import { PatientResults } from './PatientResults';

const STATUS_PARAM = 'etapa';

type TrackedStage = Exclude<ExamFilter, 'resulted'>;

function ExamTracking({
  patientId,
  status,
  onSeeResults,
}: {
  patientId: string;
  status: TrackedStage;
  onSeeResults: () => void;
}) {
  const { t } = useTranslation('encounters');
  const filtered = status !== 'all';
  return (
    <ChartCursorList<ChartExam>
      patientId={patientId}
      scope={status}
      queryKey={(cursor) => queryKeys.doctor.patientExams(patientId, status, cursor)}
      queryFn={(cursor, signal) => fetchPatientExams(patientId, status, cursor, signal)}
      getKey={(exam) => exam.id}
      dateOf={(exam) => exam.at}
      renderItem={(exam) => <ExamProgressRow exam={exam} onSeeResults={onSeeResults} />}
      label={t('exams.label')}
      pagesLabel={t('exams.pages')}
      announcement={(page) => t('exams.pageAnnouncement', { page })}
      empty={
        <EmptyState
          icon={<LuClipboardList />}
          title={t(filtered ? 'exams.emptyFilteredTitle' : 'exams.emptyTitle')}
          description={t(filtered ? 'exams.emptyFilteredText' : 'exams.emptyText')}
        />
      }
    />
  );
}

export function PatientExams({ patientId }: { patientId: string }) {
  const { t } = useTranslation('encounters');
  const [view, setView] = useChoiceParam(EXAM_VIEW_PARAM, EXAM_VIEWS);
  const [status, setStatus] = useChoiceParam(STATUS_PARAM, EXAM_FILTERS);
  const choice: ExamFilter = view === 'resultados' ? 'resulted' : status;
  const choose = (next: ExamFilter) =>
    next === 'resulted'
      ? setView('resultados', resetPageAnd([STATUS_PARAM]))
      : setStatus(next, resetPageAnd([EXAM_VIEW_PARAM]));
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label={t('exams.filter')}
        options={EXAM_FILTERS.map((value) => ({ value, label: t(`exams.filters.${value}`) }))}
        value={choice}
        onValueChange={choose}
        className="max-sm:w-full sm:w-[26rem] sm:self-start"
      />
      <Swap state={choice === 'resulted' ? 'results' : 'tracking'}>
        {choice === 'resulted' ? (
          <PatientResults patientId={patientId} />
        ) : (
          <ExamTracking patientId={patientId} status={choice} onSeeResults={() => choose('resulted')} />
        )}
      </Swap>
    </div>
  );
}
