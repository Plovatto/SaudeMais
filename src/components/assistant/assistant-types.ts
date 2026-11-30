import type { components } from '@lib/api/schema';

type Schemas = components['schemas'];

export type AssistantAction = Schemas['AssistantButtonAction'];
export type AssistantButton = Schemas['AssistantButton'];
export type AssistantScreen = Extract<AssistantAction, { type: 'navigate' }>['screen'];

export type AssistantCard = Schemas['AssistantCard'];
export type AssistantConfirmCard = Schemas['AssistantConfirmCard'];
export type AssistantResultCard = Schemas['AssistantResultCard'];
export type AssistantListCard = Schemas['AssistantListCard'];
export type AssistantMetricCard = Schemas['AssistantMetricCard'];
export type AssistantChartCard = Schemas['AssistantChartCard'];
export type AssistantTableCard = Schemas['AssistantTableCard'];
export type AssistantInsightsCard = Schemas['AssistantInsightsCard'];

export type AssistantActionState = AssistantConfirmCard['state'];
export type AssistantFormat = AssistantMetricCard['format'];
export type AssistantPeriod = AssistantInsightsCard['period'];

export type AssistantMessage = Schemas['AssistantMessage'];
export type AssistantState = Schemas['AssistantState'];
export type AssistantSendBody = Schemas['SendAssistantMessageRequest'];
export type AssistantScope = Pick<AssistantSendBody, 'mode' | 'role'>;
