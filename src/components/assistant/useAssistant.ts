import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@lib/api/api-error';
import { i18n } from '@lib/i18n';
import { errorMessage } from '@lib/messages/errors';
import { queryKeys } from '@lib/query-keys';
import { refreshPatientBookings } from '@lib/refresh-patient-bookings';
import { assistantApi } from './assistant-api';
import type { AssistantMessage, AssistantScope, AssistantSendBody, AssistantState } from './assistant-types';

export const MAX_MESSAGE_LENGTH = 1000;

const PENDING_PREFIX = 'pending-';

export type Decision = 'confirm' | 'cancel';

const ERROR_KEYS = {
  ASSISTANT_UNAVAILABLE: 'assistant:errors.unavailable',
  ASSISTANT_DAILY_LIMIT: 'assistant:errors.dailyLimit',
  ASSISTANT_BUSY: 'assistant:errors.busy',
  ASSISTANT_CONVERSATION_RESET: 'assistant:errors.reset',
  ASSISTANT_CONSENT_REQUIRED: 'assistant:errors.consent',
} as const;

const STALE_CODES = new Set(['ASSISTANT_CONVERSATION_RESET', 'ASSISTANT_CONSENT_REQUIRED']);

const isKnownCode = (code: string): code is keyof typeof ERROR_KEYS => Object.hasOwn(ERROR_KEYS, code);

export function assistantError(error: unknown): string {
  if (error instanceof ApiError && isKnownCode(error.code)) return i18n.t(ERROR_KEYS[error.code]);
  return errorMessage(error);
}

export const isDailyLimit = (error: unknown) =>
  error instanceof ApiError && error.code === 'ASSISTANT_DAILY_LIMIT';

export const isPendingMessage = (message: AssistantMessage) => message.id.startsWith(PENDING_PREFIX);

export function useAssistantState(scope: AssistantScope, enabled = true) {
  return useQuery({
    queryKey: queryKeys.assistant.state(scope.mode, scope.role),
    queryFn: ({ signal }) => assistantApi.state(scope, signal),
    refetchOnWindowFocus: false,
    enabled,
  });
}

export function useAssistantConversation(scope: AssistantScope) {
  const client = useQueryClient();
  const key = queryKeys.assistant.state(scope.mode, scope.role);
  const state = useAssistantState(scope);

  const update = (change: (current: AssistantState) => AssistantState) =>
    client.setQueryData<AssistantState>(key, (current) => current && change(current));

  const append = (messages: AssistantMessage[]) =>
    update((current) => {
      const added = new Set(messages.map((message) => message.id));
      return {
        ...current,
        messages: [
          ...current.messages.filter((message) => !isPendingMessage(message) && !added.has(message.id)),
          ...messages,
        ],
      };
    });

  const refreshWhenStale = (error: unknown) => {
    if (error instanceof ApiError && STALE_CODES.has(error.code))
      void client.invalidateQueries({ queryKey: key });
  };

  const send = useMutation({
    mutationFn: (body: AssistantSendBody) => assistantApi.send(body),
    onMutate: async ({ text }) => {
      await client.cancelQueries({ queryKey: key });
      update((current) => ({
        ...current,
        messages: [
          ...current.messages,
          {
            id: `${PENDING_PREFIX}${current.messages.length}`,
            author: 'user',
            text,
            cards: [],
            suggestions: [],
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    onSuccess: ({ messages, usage }) => {
      append(messages);
      update((current) => ({ ...current, usage }));
    },
    onError: (error) => {
      append([]);
      if (isDailyLimit(error))
        update((current) => ({ ...current, usage: { ...current.usage, used: current.usage.limit } }));
      refreshWhenStale(error);
    },
  });

  const consent = useMutation({
    mutationFn: assistantApi.consent,
    onSuccess: () => update((current) => ({ ...current, consentRequired: false })),
  });

  const resolve = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: Decision }) =>
      decision === 'confirm' ? assistantApi.confirm(id) : assistantApi.cancel(id),
    onSuccess: ({ messages }, { decision }) => {
      append(messages);
      void client.invalidateQueries({ queryKey: key });
      if (decision === 'confirm') {
        void refreshPatientBookings(client);
        void client.invalidateQueries({ queryKey: queryKeys.doctor.all });
        void client.invalidateQueries({ queryKey: queryKeys.doctorTimeOff });
      }
    },
    onError: refreshWhenStale,
  });

  const reset = useMutation({
    mutationFn: () => assistantApi.reset(scope),
    onSuccess: () => {
      send.reset();
      resolve.reset();
      update((current) => ({ ...current, messages: [] }));
      void client.invalidateQueries({ queryKey: key });
    },
  });

  return {
    state,
    send: (text: string, context: AssistantSendBody['context'], onError: () => void) =>
      send.mutate({ ...scope, text, ...(context && { context }) }, { onError }),
    sending: send.isPending,
    sendError: send.error,
    consent: () => consent.mutate(),
    consenting: consent.isPending,
    consentError: consent.error,
    resolve: (id: string, decision: Decision) => resolve.mutate({ id, decision }),
    resolving: resolve.isPending ? resolve.variables : undefined,
    resolveError: resolve.error,
    reset: () => reset.mutate(),
    resetting: reset.isPending,
    resetError: reset.error,
  };
}

export type AssistantConversation = ReturnType<typeof useAssistantConversation>;
