import { useTranslation } from 'react-i18next';
import { LuClipboardList } from 'react-icons/lu';
import { EmptyState, RadioChips, Segmented, Swap } from '@components/ui';
import { EXAM_VIEW_PARAM, EXAM_VIEWS } from '@constants/patient-results';
import { RESET_PAGE, resetPageAnd } from '@hooks/usePageParam';
import { useChoiceParam } from '@hooks/useSearchParam';
import { queryKeys } from '@lib/query-keys';
import { EXAM_FILTERS, fetchPatientExams, type ChartExam } from './chart-api';
import { ChartCursorList } from './ChartCursorList';
import { ExamProgressRow } from './ExamProgressRow';
import { PatientResults } from './PatientResults';

const STATUS_PARAM = 'etapa';

function ExamTracking({ patientId, onSeeResults }: { patientId: string; onSeeResults: () => void }) {
  const { t } = useTranslation('encounters');
  const [status, setStatus] = useChoiceParam(STATUS_PARAM, EXAM_FILTERS);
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
      filters={
        <RadioChips
          legend={t('exams.filter')}
          options={EXAM_FILTERS.map((value) => ({ value, label: t(`exams.filters.${value}`) }))}
          value={status}
          onValueChange={(next) => setStatus(next, RESET_PAGE)}
          scroll
          hideLegend
        />
      }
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
  const show = (next: (typeof EXAM_VIEWS)[number]) => setView(next, resetPageAnd([STATUS_PARAM]));
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label={t('exams.views.label')}
        options={[
          { value: 'pedidos', label: t('exams.views.tracking') },
          { value: 'resultados', label: t('exams.views.results') },
        ]}
        value={view}
        onValueChange={show}
        className="max-sm:w-full sm:w-80 sm:self-start"
      />
      <Swap state={view}>
        {view === 'pedidos' ? (
          <ExamTracking patientId={patientId} onSeeResults={() => show('resultados')} />
        ) : (
          <PatientResults patientId={patientId} />
        )}
      </Swap>
    </div>
  );
}
