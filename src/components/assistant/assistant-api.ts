import { apiFetch } from '@lib/api/api-fetch';
import type { AssistantPeriod, AssistantScope, AssistantSendBody } from './assistant-types';

const scopeQuery = ({ mode, role }: AssistantScope) => ({ mode, role });

export const assistantApi = {
  state: (scope: AssistantScope, signal?: AbortSignal) =>
    apiFetch('get', '/api/assistant/state', { query: scopeQuery(scope), ...(signal && { signal }) }),
  consent: () => apiFetch('post', '/api/assistant/consent'),
  send: (body: AssistantSendBody) => apiFetch('post', '/api/assistant/messages', { body }),
  confirm: (id: string) => apiFetch('post', '/api/assistant/actions/{id}/confirm', { params: { id } }),
  cancel: (id: string) => apiFetch('post', '/api/assistant/actions/{id}/cancel', { params: { id } }),
  summary: (period: AssistantPeriod) => apiFetch('post', '/api/assistant/reports/summary', { body: period }),
  reset: (scope: AssistantScope) =>
    apiFetch('delete', '/api/assistant/conversation', { query: scopeQuery(scope) }),
};
