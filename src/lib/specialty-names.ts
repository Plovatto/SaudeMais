import { i18n } from './i18n';
import { formatList } from './intl';

interface NamedSpecialty {
  name: string;
  rqe?: string | null | undefined;
}

export const specialtyLabel = ({ name, rqe }: NamedSpecialty) =>
  rqe ? i18n.t('common:specialtyWithRqe', { name, rqe }) : name;

export const specialtyNames = (specialties: readonly NamedSpecialty[], withRqe = false) =>
  formatList(specialties.map((specialty) => (withRqe ? specialtyLabel(specialty) : specialty.name)));
