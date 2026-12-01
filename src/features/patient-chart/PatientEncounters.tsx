import { useTranslation } from 'react-i18next';
import { LuHistory } from 'react-icons/lu';
import { EmptyState, RadioChips } from '@components/ui';
import { RESET_PAGE } from '@hooks/usePageParam';
import { useChoiceParam } from '@hooks/useSearchParam';
import { queryKeys } from '@lib/query-keys';
import { ENCOUNTER_FILTERS, fetchPatientEncounters, type Encounter } from './chart-api';
import { ChartCursorList } from './ChartCursorList';
import { EncounterCard } from './EncounterCard';
import { EncounterDetail } from './EncounterDetail';

const FILTER_PARAM = 'filtro';
const SELECTED_PARAM = 'atendimento';

export function PatientEncounters({ patientId }: { patientId: string }) {
  const { t } = useTranslation('encounters');
  const [filter, setFilter] = useChoiceParam(FILTER_PARAM, ENCOUNTER_FILTERS);
  const filtered = filter !== 'all';
  return (
    <ChartCursorList<Encounter>
      patientId={patientId}
      scope={filter}
      queryKey={(cursor) => queryKeys.doctor.patientEncounters(patientId, filter, cursor)}
      queryFn={(cursor, signal) => fetchPatientEncounters(patientId, filter, cursor, signal)}
      getKey={(encounter) => encounter.id}
      dateOf={(encounter) => encounter.at}
      renderItem={(encounter, selection) => <EncounterCard encounter={encounter} {...selection} />}
      detail={{
        param: SELECTED_PARAM,
        label: t('detail.title'),
        render: (encounter, { sheet, onClose }) => (
          <EncounterDetail
            key={encounter.id}
            patientId={patientId}
            encounter={encounter}
            {...(sheet && { onClose })}
          />
        ),
      }}
      label={t('list.label')}
      pagesLabel={t('list.pages')}
      announcement={(page) => t('list.pageAnnouncement', { page })}
      filters={
        <RadioChips
          legend={t('list.filter')}
          options={ENCOUNTER_FILTERS.map((value) => ({ value, label: t(`list.filters.${value}`) }))}
          value={filter}
          onValueChange={(next) => setFilter(next, RESET_PAGE)}
          scroll
          hideLegend
        />
      }
      empty={
        <EmptyState
          icon={<LuHistory />}
          title={t(filtered ? 'list.emptyFilteredTitle' : 'list.emptyTitle')}
          description={t(filtered ? 'list.emptyFilteredText' : 'list.emptyText')}
        />
      }
    />
  );
}
