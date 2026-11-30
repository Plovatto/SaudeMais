import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

export const SEXES = ['female', 'male', 'intersex'] as const;

export type Sex = (typeof SEXES)[number];

export const sexLabels: Readonly<Record<Sex, string>> = liveLabels({}, SEXES, (sex) =>
  i18n.t(`identity:sexes.${sex}`),
);

export const sexHints: Readonly<Record<Sex, string>> = liveLabels({}, SEXES, (sex) =>
  i18n.t(`identity:sexHints.${sex}`),
);
