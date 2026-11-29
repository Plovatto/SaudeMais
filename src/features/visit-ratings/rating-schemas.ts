import { z } from 'zod';
import { i18n } from '@lib/i18n';
import { freeText } from '@lib/validation/text';
import { MAX_SCORE, RATING_TAGS } from './rating-api';

const scoreRequired = () => i18n.t('ratings:sheet.scoreRequired');

export const ratingSchema = z.object({
  score: z
    .number({ error: scoreRequired })
    .int({ error: scoreRequired })
    .min(1, { error: scoreRequired })
    .max(MAX_SCORE, { error: scoreRequired }),
  tags: z.array(z.enum(RATING_TAGS)),
  comment: freeText(),
});

export type RatingValues = z.input<typeof ratingSchema>;
