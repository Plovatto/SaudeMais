import { formatDate } from '@lib/date';
import { i18n } from '@lib/i18n';
import type { AdminReport } from './reports-api';

export const TOP_LISTS = [
  { key: 'topSpecialties', empty: 'appointments' },
  { key: 'topExamTypes', empty: 'exams' },
] as const;

export const topListCopy = ({ key, empty }: (typeof TOP_LISTS)[number]) => ({
  title: i18n.t(`reports:topLists.${key}.title`),
  tab: i18n.t(`reports:topLists.${key}.tab`),
  rowHeader: i18n.t(`reports:topLists.${key}.rowHeader`),
  empty: i18n.t(`reports:empty.${empty}`),
});

export function seriesCopy(granularity: AdminReport['period']['granularity']) {
  const weekly = granularity === 'week';
  return {
    weekly,
    title: i18n.t(weekly ? 'reports:series.titleWeek' : 'reports:series.titleDay'),
    rowHeader: i18n.t(weekly ? 'reports:series.rowHeaderWeek' : 'reports:series.rowHeaderDay'),
    unit: i18n.t(weekly ? 'reports:series.unitWeek' : 'reports:series.unitDay'),
    rowLabel: (start: string) =>
      weekly ? i18n.t('reports:series.rowLabelWeek', { date: formatDate(start) }) : formatDate(start),
  };
}
