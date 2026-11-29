import { formatCivilDate } from '@lib/date';
import { i18n } from '@lib/i18n';

interface Identity {
  fullName: string;
  email: string;
  anonymizedAt: string | null;
}

export function deletedOn({ anonymizedAt }: Pick<Identity, 'anonymizedAt'>): string | null {
  return anonymizedAt === null
    ? null
    : i18n.t('adminUsers:deletedOn', { date: formatCivilDate(anonymizedAt) });
}

export const shownName = (user: Identity) =>
  user.anonymizedAt === null ? user.fullName : i18n.t('adminUsers:status.deleted');
