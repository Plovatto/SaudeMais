import { z } from 'zod';
import { i18n } from '@lib/i18n';
import { emptySlot, slotShape } from '@components/booking-form/slot-schema';
import { choice } from '@lib/validation/text';

export const examSchema = z.object({
  examTypeId: choice(() => i18n.t('booking:validation.examType')),
  unitId: choice(() => i18n.t('booking:validation.examUnit')),
  ...slotShape,
});

export const emptyExam: z.input<typeof examSchema> = { examTypeId: '', unitId: '', ...emptySlot };
