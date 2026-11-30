import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assistantApi } from '@components/assistant/assistant-api';
import type {
  AssistantInsightsCard,
  AssistantMessage,
  AssistantPeriod,
  AssistantScope,
  AssistantState,
} from '@components/assistant/assistant-types';
import { isDailyLimit } from '@components/assistant/useAssistant';
import { currentLanguage } from '@lib/i18n';
import { queryKeys } from '@lib/query-keys';

interface SummaryRequest {
  period: AssistantPeriod;
  language: string;
}

const isInsights = (card: AssistantMessage['cards'][number]): card is AssistantInsightsCard =>
  card.type === 'insights';

const summaryKey = ({ period, language }: SummaryRequest) =>
  queryKeys.assistant.summary(period.from, period.to, language);

const sameRequest = (one: SummaryRequest, other: SummaryRequest | undefined) =>
  one.period.from === other?.period.from &&
  one.period.to === other.period.to &&
  one.language === other.language;

export function useReportsSummary(scope: AssistantScope, period: AssistantPeriod) {
  const client = useQueryClient();
  const stateKey = queryKeys.assistant.state(scope.mode, scope.role);
  const request: SummaryRequest = { period, language: currentLanguage() };
  const cached = useQuery<AssistantMessage>({
    queryKey: summaryKey(request),
    queryFn: skipToken,
    staleTime: Infinity,
  });

  const updateUsage = (change: (usage: AssistantState['usage']) => AssistantState['usage']) =>
    client.setQueryData<AssistantState>(
      stateKey,
      (current) => current && { ...current, usage: change(current.usage) },
    );

  const generate = useMutation({
    mutationFn: ({ period: of }: SummaryRequest) => assistantApi.summary(of),
    onSuccess: ({ message, usage }, of) => {
      client.setQueryData(summaryKey(of), message);
      updateUsage(() => usage);
    },
    onError: (error) => {
      if (isDailyLimit(error)) updateUsage((usage) => ({ ...usage, used: usage.limit }));
    },
  });

  const current = sameRequest(request, generate.variables);
  return {
    insights: cached.data?.cards.find(isInsights),
    generate: () => generate.mutate(request),
    generating: generate.isPending && current,
    error: current ? generate.error : null,
  };
}
