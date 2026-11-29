import { i18n } from '@lib/i18n';

export const noPreparation = () => i18n.t('booking:preparation.none');

export const preparationText = (notes: string | null) =>
  notes ? i18n.t('booking:preparation.withNotes', { notes }) : noPreparation();
