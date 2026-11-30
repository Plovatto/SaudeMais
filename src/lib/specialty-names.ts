import { i18n } from './i18n';
import { listFormat } from './intl';

interface NamedSpecialty {
  name: string;
  rqe?: string | null | undefined;
}

const specialtyList = listFormat({ style: 'long', type: 'conjunction' });

export const specialtyLabel = ({ name, rqe }: NamedSpecialty) =>
  rqe ? i18n.t('common:specialtyWithRqe', { name, rqe }) : name;

export const specialtyNames = (specialties: readonly NamedSpecialty[], withRqe = false) =>
  specialtyList().format(
    specialties.map((specialty) => (withRqe ? specialtyLabel(specialty) : specialty.name)),
  );
