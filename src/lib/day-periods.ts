import { hourInSaoPaulo } from './date';
import { i18n } from '@lib/i18n';

export const DAY_PERIODS = [
  {
    id: 'manha',
    get label() {
      return i18n.t('common:dayPeriods.morning');
    },
    until: 12,
  },
  {
    id: 'tarde',
    get label() {
      return i18n.t('common:dayPeriods.afternoon');
    },
    until: 18,
  },
  {
    id: 'noite',
    get label() {
      return i18n.t('common:dayPeriods.evening');
    },
    until: 24,
  },
] as const;

export type DayPeriod = (typeof DAY_PERIODS)[number];

export const dayPeriodOf = (startsAt: string): DayPeriod => {
  const hour = hourInSaoPaulo(startsAt);
  return DAY_PERIODS.find(({ until }) => hour < until) ?? DAY_PERIODS[2];
};
