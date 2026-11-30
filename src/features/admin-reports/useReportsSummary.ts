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
import { queryKeys } from '@lib/query-keys';

const isInsights = (card: AssistantMessage['cards'][number]): card is AssistantInsightsCard =>
  card.type === 'insights';

const samePeriod = (one: AssistantPeriod, other: AssistantPeriod | undefined) =>
  one.from === other?.from && one.to === other.to;

export function useReportsSummary(scope: AssistantScope, period: AssistantPeriod) {
  const client = useQueryClient();
  const stateKey = queryKeys.assistant.state(scope.mode, scope.role);
  const summaryKey = (of: AssistantPeriod) => queryKeys.assistant.summary(of.from, of.to);
  const cached = useQuery<AssistantMessage>({
    queryKey: summaryKey(period),
    queryFn: skipToken,
    staleTime: Infinity,
  });

  const updateUsage = (change: (usage: AssistantState['usage']) => AssistantState['usage']) =>
    client.setQueryData<AssistantState>(
      stateKey,
      (current) => current && { ...current, usage: change(current.usage) },
    );

  const generate = useMutation({
    mutationFn: (of: AssistantPeriod) => assistantApi.summary(of),
    onSuccess: ({ message, usage }, of) => {
      client.setQueryData(summaryKey(of), message);
      updateUsage(() => usage);
    },
    onError: (error) => {
      if (isDailyLimit(error)) updateUsage((usage) => ({ ...usage, used: usage.limit }));
    },
  });

  const current = samePeriod(period, generate.variables);
  return {
    insights: cached.data?.cards.find(isInsights),
    generate: () => generate.mutate(period),
    generating: generate.isPending && current,
    error: current ? generate.error : null,
  };
}
