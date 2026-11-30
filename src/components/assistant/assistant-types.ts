import type { Role } from '@constants/areas';

export type AssistantMode = 'help' | 'reports';

export type AssistantScreen =
  | 'patient.home'
  | 'patient.bookings'
  | 'patient.new-appointment'
  | 'patient.new-exam'
  | 'patient.profile'
  | 'patient.reschedule-appointment'
  | 'patient.reschedule-exam'
  | 'patient.exam-result'
  | 'doctor.home'
  | 'doctor.agenda'
  | 'doctor.availability'
  | 'doctor.profile'
  | 'doctor.patient'
  | 'admin.home'
  | 'admin.users'
  | 'admin.user'
  | 'admin.reports'
  | 'admin.settings'
  | 'admin.audit'
  | 'admin.profile'
  | 'notifications';

export interface AssistantPeriod {
  from: string;
  to: string;
}

export type AssistantAction =
  | { type: 'navigate'; screen: AssistantScreen; params?: Record<string, string> }
  | { type: 'download'; resource: 'exam-result' | 'clinical-document'; id: string }
  | { type: 'prompt'; text: string }
  | ({ type: 'apply-period' } & AssistantPeriod);

export interface AssistantButton {
  label: string;
  action: AssistantAction;
}

export type AssistantActionState = 'pending' | 'confirmed' | 'cancelled' | 'expired' | 'failed';

export type AssistantFormat = 'count' | 'percent' | 'rating' | 'hours' | 'days';

export type AssistantBadgeTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export interface AssistantButtonsCard {
  type: 'buttons';
  buttons: AssistantButton[];
}

export interface AssistantConfirmCard {
  type: 'confirm';
  actionId: string;
  title: string;
  fields: { label: string; value: string }[];
  state: AssistantActionState;
}

export interface AssistantResultCard {
  type: 'result';
  tone: 'success' | 'error' | 'info';
  title: string;
  text?: string;
  buttons?: AssistantButton[];
}

export interface AssistantListItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: { label: string; tone: AssistantBadgeTone };
  buttons?: AssistantButton[];
}

export interface AssistantListCard {
  type: 'list';
  title: string;
  items: AssistantListItem[];
  empty?: string;
}

export interface AssistantMetricCard {
  type: 'metric';
  title: string;
  format: AssistantFormat;
  value: number;
  current: AssistantPeriod;
  previous?: AssistantPeriod & { value: number };
  delta?: { absolute: number; percent: number | null };
  better: 'up' | 'down';
}

export interface AssistantChartCard {
  type: 'chart';
  title: string;
  kind: 'line' | 'bar';
  format: AssistantFormat;
  series: { label: string; points: { label: string; value: number }[] }[];
}

export interface AssistantTableCard {
  type: 'table';
  title: string;
  columns: { key: string; label: string; format?: AssistantFormat }[];
  rows: Record<string, string | number | null>[];
}

export interface AssistantInsightsCard {
  type: 'insights';
  period: AssistantPeriod;
  items: { tone: 'positive' | 'negative' | 'neutral'; title: string; text: string; prompt: string }[];
}

export type AssistantCard =
  | AssistantButtonsCard
  | AssistantConfirmCard
  | AssistantResultCard
  | AssistantListCard
  | AssistantMetricCard
  | AssistantChartCard
  | AssistantTableCard
  | AssistantInsightsCard;

export interface AssistantMessage {
  id: string;
  author: 'user' | 'model';
  text: string;
  cards: AssistantCard[];
  suggestions: string[];
  createdAt: string;
}

export interface AssistantUsage {
  used: number;
  limit: number;
}

export interface AssistantState {
  enabled: boolean;
  consentRequired: boolean;
  usage: AssistantUsage;
  messages: AssistantMessage[];
  suggestions: string[];
}

export interface AssistantScope {
  mode: AssistantMode;
  role: Role;
}

export interface AssistantSendBody extends AssistantScope {
  text: string;
  context?: { screen?: string; period?: AssistantPeriod };
}

export interface AssistantSendResult {
  messages: AssistantMessage[];
  usage: AssistantUsage;
}

export interface AssistantActionResult {
  messages: AssistantMessage[];
}

export interface AssistantSummaryResult {
  message: AssistantMessage;
  usage: AssistantUsage;
}

type Json<Body> = { content: { 'application/json': Body } };
type NoContent = { content?: never };
type Query<Values> = { query: Values; header?: never; path?: never; cookie?: never };
type Path<Values> = { query?: never; header?: never; path: Values; cookie?: never };
type NoParameters = { query?: never; header?: never; path?: never; cookie?: never };

interface Route {
  parameters: NoParameters;
  get?: never;
  put?: never;
  post?: never;
  delete?: never;
  options?: never;
  head?: never;
  patch?: never;
  trace?: never;
}

type ActionRoute = Omit<Route, 'parameters' | 'post'> & {
  parameters: Path<{ id: string }>;
  post: { parameters: Path<{ id: string }>; responses: { 200: Json<AssistantActionResult> } };
};

declare module '@lib/api/schema' {
  interface paths {
    '/api/assistant/state': Omit<Route, 'get'> & {
      get: { parameters: Query<AssistantScope>; responses: { 200: Json<AssistantState> } };
    };
    '/api/assistant/consent': Omit<Route, 'post'> & {
      post: { parameters: NoParameters; responses: { 204: NoContent } };
    };
    '/api/assistant/messages': Omit<Route, 'post'> & {
      post: {
        parameters: NoParameters;
        requestBody: Json<AssistantSendBody>;
        responses: { 200: Json<AssistantSendResult> };
      };
    };
    '/api/assistant/actions/{id}/confirm': ActionRoute;
    '/api/assistant/actions/{id}/cancel': ActionRoute;
    '/api/assistant/reports/summary': Omit<Route, 'post'> & {
      post: {
        parameters: NoParameters;
        requestBody: Json<AssistantPeriod>;
        responses: { 200: Json<AssistantSummaryResult> };
      };
    };
    '/api/assistant/conversation': Omit<Route, 'delete'> & {
      delete: { parameters: Query<AssistantScope>; responses: { 204: NoContent } };
    };
  }
}
