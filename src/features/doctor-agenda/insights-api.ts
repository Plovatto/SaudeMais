import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { apiFetch, type ResponseOf } from '@lib/api/api-fetch';
import { queryKeys } from '@lib/query-keys';

export type DoctorInsights = ResponseOf<'/api/doctor/insights', 'get'>;

export const INSIGHT_PERIODS = ['7', '30', '90'] as const;

export type InsightPeriod = (typeof INSIGHT_PERIODS)[number];

export const DEFAULT_INSIGHT_PERIOD: InsightPeriod = '30';

export const isInsightPeriod = (value: string): value is InsightPeriod =>
  INSIGHT_PERIODS.some((period) => period === value);

export const doctorInsightsQuery = (days: InsightPeriod) =>
  queryOptions({
    queryKey: queryKeys.doctor.insights(days),
    queryFn: ({ signal }) => apiFetch('get', '/api/doctor/insights', { query: { days }, signal }),
    placeholderData: keepPreviousData,
  });
