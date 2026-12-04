import { z } from 'zod';
import { i18n } from '@lib/i18n';
import { emptySlot, slotShape } from '@components/booking-form/slot-schema';
import { VISIT_TYPES } from '@constants/visit-types';
import { choice } from '@lib/validation/text';

export const bookingSchema = z.object({
  doctorId: choice(() => i18n.t('booking:validation.doctor')),
  specialtyId: choice(() => i18n.t('booking:validation.specialty')),
  visitType: choice(() => i18n.t('booking:validation.visitType')).pipe(z.enum(VISIT_TYPES)),
  ...slotShape,
});

export const emptyBooking: z.input<typeof bookingSchema> = {
  doctorId: '',
  specialtyId: '',
  visitType: '',
  ...emptySlot,
};
