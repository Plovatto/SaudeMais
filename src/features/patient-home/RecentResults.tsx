import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { LuFileText } from 'react-icons/lu';
import { ListPlaceholder, ListRow, QueryError, SectionCard, Swap } from '@components/ui';
import { tile } from '@components/ui/styles';
import { examResultUrl } from '@constants/areas';
import { formatCivilDate } from '@lib/date';
import { recentResultsQuery, type ResultSummary } from './patient-home-api';

function summaryText(t: TFunction<'patientHome'>, { summary }: ResultSummary): string {
  if (!summary) return t('recent.available');
  if (summary.outOfRange === 0) return t('recent.within');
  return t('recent.off', { count: summary.outOfRange });
}

const RESULT_ROW_HEIGHT = 101;
const RESULT_FLOOR_ROWS = 4;

export function RecentResults() {
  const { t } = useTranslation('patientHome');
  const query = useQuery(recentResultsQuery);
  const items = query.data?.items;
  return (
    <SectionCard
      title={t('recent.title')}
      flush
      floor={RESULT_FLOOR_ROWS * RESULT_ROW_HEIGHT}
      aria-busy={query.isPending}
    >
      <Swap
        state={
          query.isError && !items ? 'error' : items?.length ? 'list' : query.isPending ? 'loading' : 'empty'
        }
      >
        {query.isError && !items ? (
          <QueryError padded error={query.error} onRetry={() => void query.refetch()} />
        ) : items?.length ? (
          <ul data-cascade className="divide-border divide-y pb-2">
            {items.map((result) => (
              <li key={result.bookingId}>
                <ListRow
                  to={examResultUrl(result.bookingId)}
                  leading={
                    <span aria-hidden className={tile}>
                      <LuFileText />
                    </span>
                  }
                  title={result.examType.name}
                  meta={`${formatCivilDate(result.startsAt, { year: false })} · ${summaryText(t, result)}`}
                />
              </li>
            ))}
          </ul>
        ) : (
          <ListPlaceholder pending={query.isPending} message={t('recent.empty')} icon={<LuFileText />} />
        )}
      </Swap>
    </SectionCard>
  );
}
