import { formatDate, formatSince, todayInSaoPaulo } from '@lib/date';
import { i18n } from '@lib/i18n';
import { formatPhone } from '@lib/phone';

function ageOf(birthDate: string, today = todayInSaoPaulo()): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

export const ageText = (birthDate: string) => {
  return i18n.t('profile:age', { count: ageOf(birthDate) });
};

export const birthDateText = (birthDate: string) => `${formatDate(birthDate)} · ${ageText(birthDate)}`;

export const phoneText = (phone: string | null) => (phone ? formatPhone(phone) : null);

export const passwordChangeText = (changedAt: string | null | undefined) =>
  changedAt
    ? i18n.t('profile:passwordChanged', { since: formatSince(changedAt) })
    : i18n.t('profile:passwordNeverChanged');
