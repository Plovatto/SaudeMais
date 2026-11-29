import { z } from 'zod';
import { i18n } from '@lib/i18n';
import { freeText } from '@lib/validation/text';

export const choice = (message: () => string) => z.string().min(1, { error: message });

export const slotShape = {
  date: choice(() => i18n.t('booking:validation.date')),
  startsAt: choice(() => i18n.t('booking:validation.startsAt')),
  notes: freeText(),
};

export const emptySlot = { date: '', startsAt: '', notes: '' };

export const toBody = <T extends { date: string; notes: string }>({ date: _date, notes, ...values }: T) => ({
  ...values,
  ...(notes && { notes }),
});
